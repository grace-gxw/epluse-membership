import { expect, test } from 'vitest'
import { anon, as, codeOf, newMember, newStaff, one, server, sql, type Who } from './helpers'

const tables = async () => (await sql("select tablename from pg_tables where schemaname = 'public' order by 1")).map((r) => r.tablename as string)
const personal = ['members', 'staff', 'staff_outlets', 'price_history', 'orders', 'order_items', 'order_events', 'payments', 'points_ledger', 'receipts', 'stamp_events', 'counter_redemptions', 'reward_claims', 'order_counters']

test('row level security is on for every table', async () => {
  expect(await sql("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).toEqual([])
})
test('no browser role can write any table, whoever is signed in', async () => {
  const people: Who[] = [anon, (await newMember()).who, (await newStaff('staff', ['gmp'])).who, (await newStaff('admin')).who]
  for (const t of await tables()) for (const who of people) {
    for (const q of [`insert into public.${t} default values`, `delete from public.${t}`, `truncate public.${t}`]) expect(`${t}: ${await codeOf(as(who, q))}`).toMatch(/permission denied/)
  }
  expect(await sql(`select table_name, privilege_type, grantee from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type <> 'SELECT'
    union all select table_name || '.' || column_name, privilege_type, grantee from information_schema.column_privileges where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type <> 'SELECT'`)).toEqual([])
})
test('a visitor reads the catalogue only', async () => {
  for (const t of personal) expect(`${t}: ${await codeOf(as(anon, `select 1 from public.${t}`))}`).toMatch(/permission denied/)
  for (const t of (await tables()).filter((x) => !personal.includes(x))) expect(await codeOf(as(anon, `select id from public.${t === 'outlet_products' ? 'outlets' : t} limit 1`))).toBe('ok')
})
test('with someone else in every table: a new member and staff of another outlet see nothing of them', async () => {
  const month = new Date(Date.now() + 7 * 3600_000).toISOString().slice(5, 7)
  const other = await newMember({ birthday: `1990-${month}-01`, points: 500 }), gmp = await newStaff('staff', ['gmp']), boss = await newStaff('admin')
  await one('update_outlet_products', { p_actor: boss.id, p_outlet: 'gmp', p_products: [2003], p_price: 43000, p_cost: 13500 })
  await one('save_receipt', { p_actor: gmp.id, p_member: other.id, p_outlet: 'gmp', p_receipt_no: 'RLS-1', p_amount: 50000, p_drinks: 1 })
  await one('request_counter_redemption', { p_member: other.id, p_outlet: 'gmp', p_product: 2003 })
  await one('claim_birthday', { p_member: other.id })
  await one('create_order', { p: { member_id: other.id, outlet_id: 'gmp', idempotency_key: 'rls', service: 'dine_in', pickup_name: 'Ann', pickup_phone: '+6281234567890', pickup_at: null, payment_method: 'gateway',
    subtotal: 43000, member_discount: 0, promo_id: null, promo_name: null, promo_discount: 0, fee: 0, total: 43000, points_used: 0,
    items: [{ product_id: 2003, name: 'Latte', qty: 1, unit_price: 43000, options: [], note: '', is_free: false, points_cost: 0 }] } })
  const m = await newMember(), tri = await newStaff('staff', ['tri'])
  const own: Record<string, string[]> = { member: ['members', 'points_ledger'], tri: ['staff', 'staff_outlets'] }
  for (const t of personal.filter((x) => x !== 'order_counters')) {
    expect([t, (await sql(`select 1 from public.${t}`)).length > 0]).toEqual([t, true]) // there is something to hide
    expect(['member', t, (await as(m.who, `select * from public.${t}`)).length]).toEqual(['member', t, own.member.includes(t) ? 1 : 0])
    expect(['tri', t, (await as(tri.who, `select * from public.${t}`)).length]).toEqual(['tri', t, own.tri.includes(t) ? 1 : 0])
  }
})
test('browser roles can call only the three read functions', async () => {
  const open = await sql(`select p.proname, r.rolname from pg_proc p cross join (values ('anon'), ('authenticated')) as r (rolname)
    where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.rolname, p.oid, 'execute') order by 1, 2`)
  expect(open.map((x) => `${x.proname} ${x.rolname}`)).toEqual(['member_balance authenticated', 'outlet_queue anon', 'outlet_queue authenticated', 'product_pairs anon', 'product_pairs authenticated'])
})
test('every security definer function pins its search path', async () => {
  expect(await sql("select proname from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and prosecdef and not coalesce(proconfig @> array['search_path=\"\"'], false)")).toEqual([])
})
test('the server key cannot touch money, points or status except through functions', async () => {
  for (const q of ["update public.orders set total = 0", "update public.payments set status = 'paid'", "insert into public.stamp_events default values", "update public.outlet_products set price = 1", "delete from public.receipts"]) {
    expect(await codeOf(as(server, q))).toMatch(/permission denied/)
  }
  expect(await codeOf(as(server, 'update public.payments set snap_token = null where false'))).toBe('ok')
})
