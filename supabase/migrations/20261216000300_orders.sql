-- Orders, payments and status changes.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null,                    -- EE-GMP-1222-014; the date has no year, so it can come back a year later
  day date not null,                    -- Jakarta date of the order
  outlet_id text not null references public.outlets (id),
  member_id uuid not null references public.members (user_id),
  idempotency_key text not null,
  service text not null check (service in ('dine_in', 'take_away')),
  pickup_name text not null,
  pickup_phone text not null,
  pickup_at timestamptz,                -- null: as soon as possible
  status text not null check (status in ('awaiting_payment', 'received', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled', 'refunded')),
  payment_method text not null check (payment_method in ('gateway', 'counter')),
  payment_status text not null check (payment_status in ('pending', 'paid', 'failed', 'expired', 'refunded')),
  subtotal int not null check (subtotal >= 0),                              -- before any discount
  member_discount int not null default 0 check (member_discount >= 0),
  promo_id int references public.promos (id),
  promo_name text,                                                          -- as the customer saw it
  promo_discount int not null default 0 check (promo_discount >= 0),
  fee int not null default 0 check (fee >= 0),
  total int not null check (total >= 0),
  points_used int not null default 0 check (points_used >= 0),
  points_earned int not null default 0 check (points_earned >= 0),
  tier_at_completion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, idempotency_key),
  unique (day, ref),
  constraint total_adds_up check (total = subtotal - member_discount - promo_discount + fee),
  constraint one_offer check (member_discount = 0 or promo_discount = 0)
);
create index on public.orders (outlet_id, created_at desc);
create index on public.orders (member_id, created_at desc);
create index on public.orders (promo_id);
create index orders_open on public.orders (outlet_id, day) where status in ('awaiting_payment', 'received', 'confirmed', 'preparing', 'ready');
create trigger touch before update on public.orders for each row execute function private.touch();

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id int not null references public.products (id),
  name text not null,                   -- copied, so a later rename does not change old orders
  qty int not null check (qty between 1 and 20),
  unit_price int not null check (unit_price >= 0),                          -- options included, after a member price
  options jsonb not null default '[]',
  note text not null default '' check (char_length(note) <= 140),
  is_free boolean not null default false,
  points_cost int not null default 0 check (points_cost >= 0)               -- per piece
);
create index on public.order_items (order_id);
create index on public.order_items (product_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  by text not null,                     -- a user id, or 'midtrans' / 'system'
  at timestamptz not null default clock_timestamp(),
  note text
);
create index on public.order_events (order_id, id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),   -- the order_id Midtrans knows
  order_id uuid not null unique references public.orders (id) on delete cascade,
  provider text not null default 'midtrans',
  amount int not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'expired', 'refunded')),
  snap_token text,
  redirect_url text,
  transaction_id text,
  payment_type text,
  last_notification jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_pending on public.payments (created_at) where status = 'pending';
create trigger touch before update on public.payments for each row execute function private.touch();

create table public.order_counters (
  outlet_id text not null references public.outlets (id),
  day date not null,
  n int not null,
  primary key (outlet_id, day)
);

alter table public.receipts add foreign key (order_id) references public.orders (id);
alter table public.points_ledger add foreign key (order_id) references public.orders (id);
create index on public.receipts (order_id);
create index on public.points_ledger (order_id);

-- ---- placing an order ----

-- The server has worked out and checked every amount (src/lib/order.ts). This function re-checks that they add up,
-- holds the points and hands out the number.
create function public.create_order(p jsonb) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders; v_n int; v_items_total int; v_items_points int;
  v_member uuid := (p ->> 'member_id')::uuid;
  v_outlet text := p ->> 'outlet_id';
  v_used int := (p ->> 'points_used')::int;
  v_day date := (now() at time zone 'Asia/Jakarta')::date;
begin
  perform private.lock_member(v_member);
  select * into o from public.orders x where x.member_id = v_member and x.idempotency_key = p ->> 'idempotency_key';
  if found then return o; end if;

  select sum(i.qty * i.unit_price), sum(i.qty * i.points_cost) into v_items_total, v_items_points
  from jsonb_to_recordset(p -> 'items') as i (qty int, unit_price int, points_cost int);
  if v_items_total is distinct from (p ->> 'subtotal')::int - (p ->> 'member_discount')::int or v_items_points is distinct from v_used then
    raise exception 'amount_mismatch';
  end if;
  if v_used > 0 and (select b.balance from private.balance(v_member, clock_timestamp()) b) < v_used then raise exception 'insufficient_points'; end if;

  insert into public.order_counters as c (outlet_id, day, n) values (v_outlet, v_day, 1)
  on conflict (outlet_id, day) do update set n = c.n + 1 returning c.n into v_n;

  insert into public.orders (ref, day, outlet_id, member_id, idempotency_key, service, pickup_name, pickup_phone, pickup_at, status, payment_method, payment_status,
    subtotal, member_discount, promo_id, promo_name, promo_discount, fee, total, points_used)
  values ('EE-' || upper(v_outlet) || '-' || to_char(v_day, 'MMDD') || '-' || lpad(v_n::text, greatest(3, length(v_n::text)), '0'), v_day, v_outlet, v_member,
    p ->> 'idempotency_key', p ->> 'service', p ->> 'pickup_name', p ->> 'pickup_phone', (p ->> 'pickup_at')::timestamptz,
    case when (p ->> 'total')::int > 0 and p ->> 'payment_method' = 'gateway' then 'awaiting_payment' else 'received' end,
    p ->> 'payment_method',
    case when (p ->> 'total')::int = 0 then 'paid' else 'pending' end,
    (p ->> 'subtotal')::int, (p ->> 'member_discount')::int, (p ->> 'promo_id')::int, p ->> 'promo_name', (p ->> 'promo_discount')::int,
    (p ->> 'fee')::int, (p ->> 'total')::int, v_used)
  returning * into o;

  insert into public.order_items (order_id, product_id, name, qty, unit_price, options, note, is_free, points_cost)
  select o.id, i.product_id, i.name, i.qty, i.unit_price, i.options, i.note, i.is_free, i.points_cost
  from jsonb_to_recordset(p -> 'items') as i (product_id int, name text, qty int, unit_price int, options jsonb, note text, is_free boolean, points_cost int);
  insert into public.order_events (order_id, status, by) values (o.id, o.status, v_member::text);
  if o.status = 'awaiting_payment' then insert into public.payments (order_id, amount) values (o.id, o.total); end if;
  if v_used > 0 then
    insert into public.points_ledger (member_id, kind, points, outlet_id, order_id, source_key, created_by)
    values (v_member, 'redeem_hold', -v_used, v_outlet, o.id, 'order:' || o.id || ':hold', v_member);
  end if;
  return o;
end $$;

-- ---- moving an order ----

-- shortcut: returned points start a new lot with a full expiry period; restore the exact old lots only if it ever matters
create function private.release_points(o public.orders) returns void language sql set search_path = '' as $$
  insert into public.points_ledger (member_id, kind, points, outlet_id, order_id, source_key)
  select o.member_id, 'redeem_release', o.points_used, o.outlet_id, o.id, 'order:' || o.id || ':release' where o.points_used > 0
  on conflict (source_key) do nothing
$$;

create function private.tier_name(p_lifetime int) returns text language sql stable set search_path = '' as $$
  select t ->> 0 from public.settings s, jsonb_array_elements(s.tiers) t where (t ->> 1)::int <= p_lifetime order by (t ->> 1)::int desc limit 1
$$;

-- Outlet staff follow the steps on the board; only management records a refund. A member may cancel until the outlet accepts the order, but not once money has been paid.
create function public.set_order_status(p_actor uuid, p_order uuid, p_to text, p_receipt_no text default null) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare o public.orders; v_staff boolean; v_earned int;
begin
  select * into o from public.orders x where x.id = p_order for update;
  if not found then raise exception 'not_found'; end if;
  v_staff := private.staff_has_outlet(p_actor, o.outlet_id);
  if p_to = 'refunded' and not private.is_admin(p_actor) then raise exception 'forbidden'; end if; -- money back is for management

  if v_staff and (
       (o.status, p_to) in (('received', 'confirmed'), ('confirmed', 'preparing'), ('preparing', 'ready'), ('ready', 'completed'), ('completed', 'refunded'))
    or (p_to = 'cancelled' and o.status in ('received', 'confirmed', 'preparing', 'ready'))
    or (p_to = 'refunded' and o.status = 'cancelled' and o.payment_status = 'paid')) then null;
  elsif p_actor = o.member_id and p_to = 'cancelled' and (o.status = 'awaiting_payment'
    or (o.status = 'received' and (o.total = 0 or (o.payment_method = 'counter' and o.payment_status = 'pending')))) then null;
  elsif v_staff then raise exception 'invalid_transition';
  else raise exception 'forbidden';
  end if;

  if p_to = 'completed' then
    if o.payment_status = 'pending' and o.payment_method = 'counter' then o.payment_status := 'paid'; end if;
    if o.payment_status <> 'paid' then raise exception 'not_paid'; end if;
    select greatest(0, (o.total - o.fee) / s.earn_rate) into v_earned from public.settings s;
    o.tier_at_completion := private.tier_name((select b.lifetime from private.balance(o.member_id, clock_timestamp()) b)); -- before this order counts
    if p_receipt_no is not null then
      if p_receipt_no !~ '^[A-Z0-9-]{1,40}$' then raise exception 'invalid_receipt'; end if;
      insert into public.receipts (outlet_id, receipt_no, member_id, amount, drinks, points, order_id, created_by)
      values (o.outlet_id, p_receipt_no, o.member_id, o.total, 0, 0, o.id, p_actor) on conflict do nothing;
      if not found then raise exception 'receipt_used'; end if;
    end if;
    if v_earned > 0 then
      insert into public.points_ledger (member_id, kind, points, outlet_id, order_id, source_key, created_by)
      values (o.member_id, 'order_earn', v_earned, o.outlet_id, o.id, 'order:' || o.id || ':earn', p_actor);
    end if;
    o.points_earned := v_earned;
  elsif p_to = 'cancelled' then
    perform private.release_points(o);
    if o.total = 0 then o.payment_status := 'refunded'; end if; -- paid with points only, and those are back: no money is owed
  elsif p_to = 'refunded' then
    perform private.release_points(o);
    if o.points_earned > 0 then
      insert into public.points_ledger (member_id, kind, points, outlet_id, order_id, source_key, created_by)
      values (o.member_id, 'earn_reverse', -o.points_earned, o.outlet_id, o.id, 'order:' || o.id || ':reverse', p_actor);
    end if;
    o.payment_status := 'refunded';
    update public.payments y set status = 'refunded' where y.order_id = o.id;
  end if;

  update public.orders x set status = p_to, payment_status = o.payment_status, points_earned = o.points_earned, tier_at_completion = o.tier_at_completion
  where x.id = o.id returning * into o;
  insert into public.order_events (order_id, status, by) values (o.id, p_to, p_actor::text);
  return o;
end $$;

-- ---- payment status from Midtrans ----

-- The same status may arrive many times, late, or in the wrong order.
create function public.apply_payment(p_payment uuid, p_status text, p_amount int, p_transaction_id text, p_payment_type text, p_raw jsonb) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare y public.payments; o public.orders;
begin
  -- Order first, then payment: the same sequence as set_order_status, so the two cannot block each other.
  select x.* into o from public.orders x join public.payments z on z.order_id = x.id where z.id = p_payment for update of x;
  if not found then raise exception 'not_found'; end if;
  select * into y from public.payments z where z.id = p_payment for update;
  if p_amount is distinct from y.amount then raise exception 'amount_mismatch'; end if;
  if p_status = y.status or p_status = 'pending' or y.status = 'refunded' or (y.status = 'paid' and p_status = 'expired') then return o; end if;

  -- A refused card is not the end: in the same Midtrans window the customer can pay another way until the link expires (15 minutes).
  -- After 20 minutes (STALE_MS in src/lib/payments.ts) the clean-up asks again, and then it counts.
  if p_status = 'failed' and o.status = 'awaiting_payment' and y.created_at > now() - interval '20 minutes' then return o; end if;

  update public.payments z set status = p_status, transaction_id = p_transaction_id, payment_type = p_payment_type, last_notification = p_raw where z.id = y.id;
  -- A refund made at Midtrans is only recorded here; staff mark the order, which also settles the points.
  if p_status = 'refunded' then return o; end if;

  if p_status = 'paid' and o.status = 'awaiting_payment' then
    update public.orders x set status = 'received', payment_status = 'paid' where x.id = o.id returning * into o;
    insert into public.order_events (order_id, status, by) values (o.id, 'received', 'midtrans');
  elsif o.status = 'awaiting_payment' then
    perform private.release_points(o);
    update public.orders x set status = 'cancelled', payment_status = p_status where x.id = o.id returning * into o;
    insert into public.order_events (order_id, status, by) values (o.id, 'cancelled', 'midtrans');
  elsif o.status not in ('completed', 'refunded') then
    -- Paid after it was cancelled: a refund is due. Or, rarely, a bank takes a settled payment back: staff see it is unpaid.
    update public.orders x set payment_status = p_status where x.id = o.id returning * into o;
  end if;
  return o;
end $$;

-- ---- small public facts, without customer data ----

-- Drinks still to be made for orders that want them as soon as possible.
create function public.outlet_queue(p_outlet text) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(i.qty), 0)::int
  from public.orders o join public.order_items i on i.order_id = o.id join public.products p on p.id = i.product_id
  where o.outlet_id = p_outlet and o.day = (now() at time zone 'Asia/Jakarta')::date and o.status in ('received', 'confirmed', 'preparing')
    and o.pickup_at is null and p.kind = 'drink'
$$;

-- What goes with an item: the pair chosen by staff, then what is bought with it most at this outlet. At most three, on sale only.
create function public.product_pairs(p_outlet text, p_product int) returns setof int
language sql stable security definer set search_path = '' as $$
  with together as (
    select b.product_id, count(distinct o.id) as n
    from public.order_items a
    join public.orders o on o.id = a.order_id and o.outlet_id = p_outlet and o.status = 'completed'
    join public.order_items b on b.order_id = o.id and b.product_id <> p_product
    where a.product_id = p_product group by b.product_id
    union all
    select p.pair_product_id, 9223372036854775807 from public.products p where p.id = p_product and p.pair_product_id is not null)
  select t.product_id from together t
  join public.outlet_products op on op.outlet_id = p_outlet and op.product_id = t.product_id and op.available
  join public.products p on p.id = t.product_id and not p.archived and p.kind <> 'display'
  group by t.product_id order by max(t.n) desc, t.product_id limit 3
$$;

-- ---- leaving ----

-- Erases the person but keeps orders, receipts and points for the books. Run by an admin when a member asks.
create function public.anonymize_member(p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_member(p_member);
  if exists (select 1 from public.orders o where o.member_id = p_member and (o.status not in ('completed', 'cancelled', 'refunded') or (o.status = 'cancelled' and o.payment_status = 'paid'))) then
    raise exception 'open_orders';
  end if;
  update public.members m set name = '', email = null, phone = null, birthday = null where m.user_id = p_member;
  update public.orders o set pickup_name = '', pickup_phone = '' where o.member_id = p_member;
  update public.order_items i set note = '' from public.orders o where o.id = i.order_id and o.member_id = p_member and i.note <> '';
  update public.payments y set last_notification = null from public.orders o where o.id = y.order_id and o.member_id = p_member;
  delete from public.counter_redemptions c where c.member_id = p_member and c.status = 'requested';
  delete from auth.users u where u.id = p_member;
end $$;

-- ---- access ----

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.payments enable row level security;
alter table public.order_counters enable row level security;

create policy "own orders or own outlets" on public.orders for select to authenticated
  using (member_id = (select auth.uid()) or outlet_id in (select private.my_outlets()));
-- These follow the order: whoever can read it (policy above) can read its lines.
create policy "with the order" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "with the order" on public.order_events for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "outlet staff" on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.outlet_id in (select private.my_outlets())));

grant select on public.orders, public.order_items, public.order_events, public.payments to authenticated, service_role;
grant update (snap_token, redirect_url) on public.payments to service_role;
grant execute on function public.outlet_queue(text), public.product_pairs(text, int) to anon, authenticated, service_role;
grant execute on function
  public.create_order(jsonb), public.set_order_status(uuid, uuid, text, text),
  public.apply_payment(uuid, text, int, text, text, jsonb), public.anonymize_member(uuid) to service_role;

alter publication supabase_realtime add table public.orders, public.order_events;
