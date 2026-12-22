import { expect, test } from 'vitest'
import { anon, as, codeOf, newMember, newStaff, server, sql, type Who } from './helpers'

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
test('a new member sees nothing of anyone else', async () => {
  const m = await newMember()
  for (const t of personal.filter((x) => x !== 'order_counters')) {
    const mine = t === 'members' || t === 'points_ledger' ? 1 : 0
    expect([t, (await as(m.who, `select * from public.${t}`)).length]).toEqual([t, mine])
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
