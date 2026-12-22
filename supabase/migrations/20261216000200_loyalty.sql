-- Points, stamps, receipts and rewards. Every change goes through a function that checks who asks,
-- locks the member, and writes a row with a unique key, so nothing is counted twice.

create table public.points_ledger (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (user_id),
  kind text not null check (kind in ('welcome', 'order_earn', 'receipt_earn', 'redeem_hold', 'redeem_release', 'redeem_counter', 'earn_reverse', 'birthday', 'adjust')),
  points int not null check (points <> 0),
  outlet_id text references public.outlets (id),
  order_id uuid,
  receipt_no text,
  source_key text not null unique,
  expires_at timestamptz,
  note text,
  created_by uuid,
  -- Not now(): a call that waited for the member lock must sort after the one it waited for.
  created_at timestamptz not null default clock_timestamp(),
  check ((points > 0) = (expires_at is not null))
);
create index on public.points_ledger (member_id, created_at, id);
create index on public.points_ledger (created_at);

create table public.receipts (
  outlet_id text not null references public.outlets (id),
  receipt_no text not null check (receipt_no ~ '^[A-Z0-9-]{1,40}$'),
  member_id uuid not null references public.members (user_id),
  amount int not null check (amount >= 0),
  drinks int not null check (drinks >= 0),
  points int not null check (points >= 0),
  order_id uuid,                                  -- set when the till receipt belongs to an online order
  created_by uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (outlet_id, receipt_no)             -- one receipt counts once
);
create index on public.receipts (member_id, created_at desc);

create table public.stamp_events (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (user_id),
  kind text not null check (kind in ('stamp', 'redeem')),
  qty int not null check (qty > 0),               -- for a redeem: the stamps it cost
  outlet_id text not null references public.outlets (id),
  receipt_no text,
  redeem_no int,
  created_by uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  unique (member_id, redeem_no),
  check ((kind = 'redeem') = (redeem_no is not null))
);
create index on public.stamp_events (member_id, created_at desc);

create table public.counter_redemptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (user_id),
  outlet_id text not null references public.outlets (id),
  product_id int not null references public.products (id),
  points int not null check (points > 0),
  status text not null default 'requested' check (status in ('requested', 'confirmed')),
  requested_at timestamptz not null default clock_timestamp(),
  confirmed_by uuid,
  confirmed_at timestamptz
);
create index on public.counter_redemptions (member_id, requested_at desc);

create table public.reward_claims (
  member_id uuid not null references public.members (user_id),
  kind text not null check (kind = 'birthday'),
  period text not null,                           -- the year, for a birthday
  claimed_at timestamptz not null default clock_timestamp(),
  primary key (member_id, kind, period)
);

-- The expiry is fixed when points are earned, so a later change of the rule only affects new points.
create function private.set_expiry() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.points > 0 and new.expires_at is null then
    select ((new.created_at at time zone 'Asia/Jakarta') + make_interval(months => s.points_expiry_months)) at time zone 'Asia/Jakarta'
      into new.expires_at from public.settings s;
  end if;
  return new;
end $$;
create trigger set_expiry before insert on public.points_ledger for each row execute function private.set_expiry();

-- ---- balance ----

-- shortcut: walks the member's whole ledger each time; store a running balance if a member ever has thousands of rows
create function private.balance(p_member uuid, p_at timestamptz)
returns table (balance int, lifetime int, next_expiry_at timestamptz, next_expiry_points int, stamps int)
language plpgsql stable set search_path = '' as $$
declare
  e record; amt int[] := '{}'; exp timestamptz[] := '{}'; need int; take int;
begin
  for e in select l.points, l.created_at, l.expires_at from public.points_ledger l
           where l.member_id = p_member and l.created_at <= p_at order by l.created_at, l.id loop
    if e.points > 0 then
      amt := amt || e.points; exp := exp || e.expires_at;
    else -- spend the oldest points that were still valid at that moment
      need := -e.points;
      for i in 1 .. cardinality(amt) loop
        exit when need = 0;
        if amt[i] > 0 and exp[i] > e.created_at then
          take := least(amt[i], need); amt[i] := amt[i] - take; need := need - take;
        end if;
      end loop;
    end if;
  end loop;
  select coalesce(sum(x.a), 0), min(x.t) into balance, next_expiry_at from unnest(amt, exp) as x (a, t) where x.a > 0 and x.t > p_at;
  select coalesce(sum(x.a), 0) into next_expiry_points from unnest(amt, exp) as x (a, t)
    where x.a > 0 and x.t >= next_expiry_at and x.t < next_expiry_at + interval '1 day';
  select coalesce(sum(l.points), 0) into lifetime from public.points_ledger l
    where l.member_id = p_member and l.created_at <= p_at and l.points > 0 and l.kind in ('welcome', 'order_earn', 'receipt_earn', 'birthday', 'adjust');
  select coalesce(sum(case s.kind when 'stamp' then s.qty else -s.qty end), 0) into stamps from public.stamp_events s
    where s.member_id = p_member and s.created_at <= p_at;
  return next;
end $$;

create function public.member_balance(p_member uuid, p_at timestamptz default clock_timestamp())
returns table (balance int, lifetime int, next_expiry_at timestamptz, next_expiry_points int, stamps int)
language plpgsql stable security definer set search_path = '' as $$
begin
  -- The Data API switches to the caller's role, so this holds inside a security definer function too.
  if p_member is distinct from (select auth.uid()) and current_setting('role', true) is distinct from 'service_role' then
    raise exception 'forbidden';
  end if;
  return query select * from private.balance(p_member, p_at);
end $$;

-- Every function that spends points or stamps takes this lock first.
create function private.lock_member(p_member uuid) returns void language plpgsql set search_path = '' as $$
begin
  perform 1 from public.members m where m.user_id = p_member for no key update;
  if not found then raise exception 'not_found'; end if;
end $$;

-- Null when the item cannot be redeemed at this outlet.
create function private.points_price(p_outlet text, p_product int) returns int
language sql stable set search_path = '' as $$
  select greatest(1, round(op.ingredient_cost::numeric / s.points_divisor))::int
  from public.outlet_products op join public.products p on p.id = op.product_id cross join public.settings s
  where op.outlet_id = p_outlet and op.product_id = p_product and op.available and op.ingredient_cost > 0 and not p.archived and p.kind <> 'display'
$$;

-- ---- joining and leaving ----

-- Called after the phone number was verified and the privacy policy accepted. Safe to call again.
create function public.ensure_member(p_user uuid, p_phone text, p_name text, p_email text, p_birthday date) returns public.members
language plpgsql security definer set search_path = '' as $$
declare
  m public.members; b bytea; v_code text;
  abc constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; -- without the look-alikes 0 O 1 I
begin
  select * into m from public.members x where x.user_id = p_user;
  if found then return m; end if;
  if coalesce(p_phone, '') = '' then raise exception 'phone_required'; end if;
  loop
    b := uuid_send(gen_random_uuid());
    select 'EE-' || string_agg(substr(abc, get_byte(b, i) % 32 + 1, 1), '' order by n) filter (where n <= 4)
        || '-' || string_agg(substr(abc, get_byte(b, i) % 32 + 1, 1), '' order by n) filter (where n > 4)
      into v_code from unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) with ordinality as x (i, n); -- the fully random bytes of a v4 uuid
    begin
      insert into public.members (user_id, code, name, email, phone, birthday, consented_at)
      values (p_user, v_code, p_name, p_email, p_phone, p_birthday, now()) on conflict (user_id) do nothing;
      exit;
    exception when unique_violation then
      if exists (select 1 from public.members x where x.phone = p_phone) then raise exception 'phone_taken'; end if;
    end;
  end loop;
  insert into public.points_ledger (member_id, kind, points, source_key)
  select p_user, 'welcome', s.welcome_points, 'welcome:' || p_user from public.settings s where s.welcome_points > 0
  on conflict (source_key) do nothing;
  select * into m from public.members x where x.user_id = p_user;
  return m;
end $$;

-- Erases the person but keeps orders, receipts and points for the books. Run by an admin on request.
create function public.anonymize_member(p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_member(p_member);
  update public.members m set name = '', email = null, phone = null, birthday = null where m.user_id = p_member;
  delete from public.counter_redemptions c where c.member_id = p_member and c.status = 'requested';
  delete from auth.users u where u.id = p_member;
end $$;

-- ---- stamp desk ----

create function public.save_receipt(p_actor uuid, p_member uuid, p_outlet text, p_receipt_no text, p_amount int, p_drinks int) returns public.receipts
language plpgsql security definer set search_path = '' as $$
declare s public.settings; r public.receipts; v_points int;
begin
  if not private.staff_has_outlet(p_actor, p_outlet) then raise exception 'forbidden'; end if;
  select * into s from public.settings;
  if p_receipt_no is null or p_receipt_no !~ '^[A-Z0-9-]{1,40}$' then raise exception 'invalid_receipt'; end if;
  if p_amount is null or p_amount not between 0 and s.receipt_max_amount then raise exception 'invalid_amount'; end if;
  if p_drinks is null or p_drinks not between 0 and s.stamp_max_per_receipt then raise exception 'invalid_drinks'; end if;
  v_points := p_amount / s.earn_rate;
  if v_points = 0 and p_drinks = 0 then raise exception 'nothing_to_save'; end if;
  perform private.lock_member(p_member);
  insert into public.receipts (outlet_id, receipt_no, member_id, amount, drinks, points, created_by)
  values (p_outlet, p_receipt_no, p_member, p_amount, p_drinks, v_points, p_actor)
  on conflict do nothing returning * into r;
  if r.receipt_no is null then raise exception 'receipt_used'; end if;
  if v_points > 0 then
    insert into public.points_ledger (member_id, kind, points, outlet_id, receipt_no, source_key, created_by)
    values (p_member, 'receipt_earn', v_points, p_outlet, p_receipt_no, 'receipt:' || p_outlet || ':' || p_receipt_no, p_actor);
  end if;
  if p_drinks > 0 then
    insert into public.stamp_events (member_id, kind, qty, outlet_id, receipt_no, created_by)
    values (p_member, 'stamp', p_drinks, p_outlet, p_receipt_no, p_actor);
  end if;
  return r;
end $$;

create function public.redeem_free_drink(p_actor uuid, p_member uuid, p_outlet text) returns public.stamp_events
language plpgsql security definer set search_path = '' as $$
declare e public.stamp_events; v_goal int;
begin
  if not private.staff_has_outlet(p_actor, p_outlet) then raise exception 'forbidden'; end if;
  perform private.lock_member(p_member);
  select s.stamp_goal into v_goal from public.settings s;
  if (select b.stamps from private.balance(p_member, clock_timestamp()) b) < v_goal then raise exception 'not_enough_stamps'; end if;
  insert into public.stamp_events (member_id, kind, qty, outlet_id, redeem_no, created_by)
  select p_member, 'redeem', v_goal, p_outlet, coalesce(max(x.redeem_no), 0) + 1, p_actor from public.stamp_events x where x.member_id = p_member
  returning * into e;
  return e;
end $$;

-- ---- redeeming points at the counter: the member asks (QR), staff confirm ----

create function public.request_counter_redemption(p_member uuid, p_outlet text, p_product int) returns public.counter_redemptions
language plpgsql security definer set search_path = '' as $$
declare r public.counter_redemptions; v_points int := private.points_price(p_outlet, p_product);
begin
  if v_points is null then raise exception 'not_redeemable'; end if;
  perform private.lock_member(p_member);
  if (select b.balance from private.balance(p_member, clock_timestamp()) b) < v_points then raise exception 'insufficient_points'; end if;
  delete from public.counter_redemptions c where c.member_id = p_member and c.status = 'requested'; -- only the newest QR counts
  insert into public.counter_redemptions (member_id, outlet_id, product_id, points) values (p_member, p_outlet, p_product, v_points) returning * into r;
  return r;
end $$;

create function public.confirm_counter_redemption(p_actor uuid, p_request uuid) returns public.counter_redemptions
language plpgsql security definer set search_path = '' as $$
declare r public.counter_redemptions;
begin
  select * into r from public.counter_redemptions c where c.id = p_request;
  if not found then raise exception 'not_found'; end if;
  if not private.staff_has_outlet(p_actor, r.outlet_id) then raise exception 'forbidden'; end if;
  perform private.lock_member(r.member_id);
  select * into r from public.counter_redemptions c where c.id = p_request; -- again, now that nobody else can change it
  if not found then raise exception 'not_found'; end if;
  if r.status = 'confirmed' then raise exception 'already_confirmed'; end if;
  if r.requested_at < now() - interval '1 day' then raise exception 'request_expired'; end if;
  if (select b.balance from private.balance(r.member_id, clock_timestamp()) b) < r.points then raise exception 'insufficient_points'; end if;
  insert into public.points_ledger (member_id, kind, points, outlet_id, source_key, created_by)
  values (r.member_id, 'redeem_counter', -r.points, r.outlet_id, 'counter:' || r.id, p_actor);
  update public.counter_redemptions c set status = 'confirmed', confirmed_by = p_actor, confirmed_at = clock_timestamp() where c.id = p_request returning * into r;
  return r;
end $$;

-- ---- rewards and corrections ----

create function public.claim_birthday(p_member uuid, p_at timestamptz default clock_timestamp()) returns public.points_ledger
language plpgsql security definer set search_path = '' as $$
declare l public.points_ledger; v_birthday date; v_today date := (p_at at time zone 'Asia/Jakarta')::date; v_year text := extract(year from v_today)::text; v_points int;
begin
  perform private.lock_member(p_member);
  select m.birthday into v_birthday from public.members m where m.user_id = p_member;
  select s.birthday_points into v_points from public.settings s;
  if v_birthday is null or extract(month from v_birthday) <> extract(month from v_today) or v_points = 0 then raise exception 'not_birthday_month'; end if;
  insert into public.reward_claims (member_id, kind, period) values (p_member, 'birthday', v_year) on conflict do nothing;
  if not found then raise exception 'already_claimed'; end if;
  insert into public.points_ledger (member_id, kind, points, source_key, created_at)
  values (p_member, 'birthday', v_points, 'birthday:' || p_member || ':' || v_year, p_at) returning * into l;
  return l;
end $$;

create function public.adjust_points(p_actor uuid, p_member uuid, p_points int, p_note text) returns public.points_ledger
language plpgsql security definer set search_path = '' as $$
declare l public.points_ledger;
begin
  if not private.is_admin(p_actor) then raise exception 'forbidden'; end if;
  if coalesce(p_points, 0) = 0 then raise exception 'invalid_amount'; end if;
  if coalesce(trim(p_note), '') = '' then raise exception 'note_required'; end if;
  perform private.lock_member(p_member);
  if p_points < 0 and (select b.balance from private.balance(p_member, clock_timestamp()) b) < -p_points then raise exception 'insufficient_points'; end if;
  insert into public.points_ledger (member_id, kind, points, source_key, note, created_by)
  values (p_member, 'adjust', p_points, 'adjust:' || gen_random_uuid(), trim(p_note), p_actor) returning * into l;
  return l;
end $$;

-- ---- access ----

alter table public.points_ledger enable row level security;
alter table public.receipts enable row level security;
alter table public.stamp_events enable row level security;
alter table public.counter_redemptions enable row level security;
alter table public.reward_claims enable row level security;

create policy "own rows or own outlets" on public.points_ledger for select to authenticated
  using (member_id = (select auth.uid()) or outlet_id in (select private.my_outlets()) or (select private.is_admin((select auth.uid()))));
create policy "own rows or own outlets" on public.receipts for select to authenticated
  using (member_id = (select auth.uid()) or outlet_id in (select private.my_outlets()));
create policy "own rows or own outlets" on public.stamp_events for select to authenticated
  using (member_id = (select auth.uid()) or outlet_id in (select private.my_outlets()));
create policy "own rows or own outlets" on public.counter_redemptions for select to authenticated
  using (member_id = (select auth.uid()) or outlet_id in (select private.my_outlets()));
create policy "own rows" on public.reward_claims for select to authenticated using (member_id = (select auth.uid()));

grant select on public.points_ledger, public.receipts, public.stamp_events, public.counter_redemptions, public.reward_claims to authenticated, service_role;
grant execute on function public.member_balance(uuid, timestamptz) to authenticated, service_role;
grant execute on function
  public.ensure_member(uuid, text, text, text, date), public.anonymize_member(uuid),
  public.save_receipt(uuid, uuid, text, text, int, int), public.redeem_free_drink(uuid, uuid, text),
  public.request_counter_redemption(uuid, text, int), public.confirm_counter_redemption(uuid, uuid),
  public.claim_birthday(uuid, timestamptz), public.adjust_points(uuid, uuid, int, text) to service_role;

-- The stamp card updates by itself while the member stands at the counter.
alter publication supabase_realtime add table public.points_ledger, public.stamp_events;
