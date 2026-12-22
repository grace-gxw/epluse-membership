-- The report page, in one call. Finished orders only, placed between p_from (included) and p_to (excluded); p_outlet null: all outlets.
-- Product and category revenue is before a promo, because a promo is taken off the whole order.
create function public.insights(p_outlet text, p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = '' as $$
with o as materialized (
  select *, (created_at at time zone 'Asia/Jakarta')::date as local_day from public.orders
  where created_at >= coalesce(p_from, '-infinity') and created_at < coalesce(p_to, 'infinity') and (p_outlet is null or outlet_id = p_outlet)),
done as materialized (select * from o where status = 'completed'),
items as materialized (select i.*, d.tier_at_completion from public.order_items i join done d on d.id = i.order_id),
total as (select coalesce(sum(total), 0)::bigint as sales, count(*)::int as n from done),
product as (
  select i.product_id as id, max(p.name) as name, max(p.category_id) as category_id, sum(i.qty)::int as units, sum(i.qty * i.unit_price)::bigint as revenue, count(distinct i.order_id) as orders
  from items i join public.products p on p.id = i.product_id group by i.product_id),
buyers as (select member_id, count(*) as n from done group by member_id),
tier as (select t ->> 0 as name, (t ->> 1)::int as floor, lead((t ->> 1)::int) over (order by (t ->> 1)::int) as next from public.settings s, jsonb_array_elements(s.tiers) t),
lifetime as (
  select m.user_id, coalesce(sum(l.points) filter (where l.points > 0 and l.kind in ('welcome', 'order_earn', 'receipt_earn', 'birthday', 'adjust')), 0) as points
  from public.members m left join public.points_ledger l on l.member_id = m.user_id where m.phone is not null group by m.user_id)
select jsonb_build_object(
  'online', (select jsonb_build_object('sales', t.sales, 'orders', t.n, 'avg', coalesce(round(t.sales::numeric / nullif(t.n, 0)), 0),
      -- Of all orders that ended. A cancelled order that was paid back is 'refunded' now, and still counts as cancelled.
      'cancelRate', coalesce((select count(*) filter (where status = 'cancelled' or (status = 'refunded' and exists (select 1 from public.order_events e where e.order_id = o.id and e.status = 'cancelled')))::float
        / nullif(count(*) filter (where status in ('completed', 'cancelled', 'refunded')), 0) from o), 0),
      'open', (select count(*) from o where status in ('received', 'confirmed', 'preparing', 'ready'))) from total t),
  'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'orders', coalesce(x.n, 0), 'revenue', coalesce(x.revenue, 0)) order by d.day), '[]')
    from (select generate_series(coalesce((p_from at time zone 'Asia/Jakarta')::date, (select min(local_day) from done)),
      coalesce(((p_to - interval '1 microsecond') at time zone 'Asia/Jakarta')::date, (now() at time zone 'Asia/Jakarta')::date), interval '1 day') as day) d
    left join (select local_day, count(*) as n, sum(total) as revenue from done group by local_day) x on x.local_day = d.day::date),
  'outlets', (select coalesce(jsonb_agg(jsonb_build_object('outlet', x.outlet_id, 'revenue', x.revenue, 'transactions', x.n) order by x.revenue desc), '[]')
    from (select outlet_id, sum(total) as revenue, count(*) as n from done group by outlet_id) x),
  'products', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'units', p.units, 'revenue', p.revenue,
      'share', p.share, 'frequency', p.orders::float / (select n from total)) order by p.revenue desc, p.id), '[]')
    from (select x.*, coalesce(x.revenue::float / nullif((select sum(revenue) from product), 0), 0) as share from product x) p),
  'categories', (select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'revenue', x.revenue) order by x.revenue desc), '[]')
    from (select c.name, sum(p.revenue) as revenue from product p join public.categories c on c.id = p.category_id group by c.name) x),
  'pairs', (select coalesce(jsonb_agg(jsonb_build_object('a', x.a, 'b', x.b, 'count', x.n) order by x.n desc, x.a, x.b), '[]')
    from (select pa.name as a, pb.name as b, count(distinct i.order_id) as n from items i join items j on j.order_id = i.order_id and j.product_id > i.product_id
      join public.products pa on pa.id = i.product_id join public.products pb on pb.id = j.product_id group by pa.name, pb.name order by n desc, a, b limit 6) x),
  'favouritesByTier', (select coalesce(jsonb_agg(jsonb_build_object('tier', f.name, 'products', f.products) order by f.floor), '[]')
    from (select t.name, t.floor, jsonb_agg(x.name order by x.units desc, x.product_id) as products
      from (select i.tier_at_completion, i.product_id, max(p.name) as name, sum(i.qty) as units, row_number() over (partition by i.tier_at_completion order by sum(i.qty) desc, i.product_id) as rank
        from items i join public.products p on p.id = i.product_id group by i.tier_at_completion, i.product_id) x
      join tier t on t.name = x.tier_at_completion where x.rank <= 3 group by t.name, t.floor) f),
  'members', jsonb_build_object(
    'repeatRate', coalesce((select count(*) filter (where n >= 2)::float / nullif(count(*), 0) from buyers), 0),
    'tiers', (select jsonb_agg(jsonb_build_object('tier', t.name, 'count', (select count(*) from lifetime l where l.points >= t.floor and (t.next is null or l.points < t.next))) order by t.floor) from tier t)),
  'points', (select jsonb_build_object('issued', coalesce(sum(l.points) filter (where l.points > 0 and l.kind <> 'redeem_release'), 0),
      'redeemed', coalesce(-sum(l.points) filter (where l.kind in ('redeem_hold', 'redeem_release', 'redeem_counter')), 0))
    from public.points_ledger l where l.created_at >= coalesce(p_from, '-infinity') and l.created_at < coalesce(p_to, 'infinity') and (p_outlet is null or l.outlet_id = p_outlet)),
  -- Member prices have no promo id: they are one offer together.
  'promos', (select coalesce(jsonb_agg(jsonb_build_object('id', x.promo_id, 'name', x.name, 'orders', x.n, 'discount', x.discount) order by x.discount desc), '[]')
    from (select promo_id, max(promo_name) as name, count(*) as n, sum(promo_discount + member_discount) as discount from done where promo_discount + member_discount > 0 group by promo_id) x))
$$;
grant execute on function public.insights(text, timestamptz, timestamptz) to service_role;
