import { expect, test } from 'vitest'
import { anon, as, codeOf, newMember, newStaff, one, rpc, server, sql } from './helpers'

const id = async (name: string) => (await sql('select id from public.products where name = $1', [name]))[0].id as number
const cell = async (outlet: string, product: number) => (await sql('select price, available, ingredient_cost from public.outlet_products where outlet_id = $1 and product_id = $2', [outlet, product]))[0]

test('anyone reads the catalogue, nobody writes it from the browser', async () => {
  expect(await as(anon, 'select id from public.outlets')).toHaveLength(6)
  expect(await as(anon, "select * from public.outlet_products where outlet_id = 'gmp'")).toHaveLength(40)
  expect(await codeOf(as(anon, "insert into public.categories (name) values ('x')"))).toMatch(/permission denied/)
  const m = await newMember()
  expect(await codeOf(as(m.who, 'update public.outlet_products set price = 1'))).toMatch(/permission denied/)
})
test('a member sees only their own row, outlet staff see none, an admin sees all', async () => {
  const a = await newMember(), b = await newMember(), s = await newStaff('staff', ['gmp']), ad = await newStaff('admin')
  const q = 'select user_id from public.members where user_id = $1'
  expect(await as(a.who, q, [a.id])).toHaveLength(1)
  expect(await as(a.who, q, [b.id])).toEqual([])
  expect(await as(s.who, q, [b.id])).toEqual([])
  expect(await as(ad.who, q, [b.id])).toHaveLength(1)
})
test('settings defaults', async () => {
  expect((await as(anon, 'select * from public.settings'))[0]).toMatchObject({ earn_rate: 10000, points_divisor: 300, points_expiry_months: 6, welcome_points: 50,
    service_fee: 0, birthday_points: 50, stamp_goal: 10, stamp_max_per_receipt: 10, receipt_max_amount: 50000000,
    tiers: [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]] })
})
test('outlet staff change availability, only an admin changes price and cost', async () => {
  const s = await newStaff('staff', ['gmp']), ad = await newStaff('admin'), espresso = await id('Espresso')
  const change = (actor: string, o: object, outlet = 'gmp') => codeOf(rpc('update_outlet_products', { p_actor: actor, p_outlet: outlet, p_products: [espresso], ...o }))
  expect(await change(s.id, { p_available: false })).toBe('ok')
  expect(await cell('gmp', espresso)).toMatchObject({ price: 20000, available: false })
  expect(await change(s.id, { p_price: 21000 })).toBe('forbidden')
  expect(await change(s.id, { p_cost: 4200 })).toBe('forbidden')
  expect(await change(ad.id, { p_price: 21000, p_cost: 4200, p_available: true })).toBe('ok')
  expect(await cell('gmp', espresso)).toEqual({ price: 21000, available: true, ingredient_cost: 4200 })
  expect(await cell('tri', espresso)).toMatchObject({ price: 20000, ingredient_cost: null })
  await change(ad.id, { p_price: 21000 }) // same price: no history row
  expect(await sql("select old_price, new_price, changed_by from public.price_history where outlet_id = 'gmp' and product_id = $1", [espresso]))
    .toEqual([{ old_price: 20000, new_price: 21000, changed_by: ad.id }])
  expect(await change(ad.id, { p_price: -1 })).toBe('invalid_amount')
})
test('staff of another outlet, a blocked account and a member are refused', async () => {
  const s = await newStaff('staff', ['tri']), off = await newStaff('admin'), m = await newMember(), latte = await id('Latte')
  await sql('update public.staff set active = false where user_id = $1', [off.id])
  for (const actor of [s.id, off.id, m.id, null]) {
    expect(await codeOf(rpc('update_outlet_products', { p_actor: actor, p_outlet: 'gmp', p_products: [latte], p_available: false }))).toBe('forbidden')
  }
})
test('save_product: a new item is on sale at every outlet, an edit keeps prices', async () => {
  const ad = await newStaff('admin'), s = await newStaff('staff', ['gmp'])
  const p = { name: 'Test Tonic', category_id: 1, kind: 'drink', description: 'Bright.', price: 41000, drink_profile: { temps: 'iced', sugar: true, ice: true, milk: false }, option_groups: [] }
  expect(await codeOf(rpc('save_product', { p_actor: s.id, p }))).toBe('forbidden')
  const made = await one('save_product', { p_actor: ad.id, p })
  expect(made).toMatchObject({ name: 'Test Tonic', sku: `COF-${made.id}`, archived: false })
  expect(await sql('select distinct price, available from public.outlet_products where product_id = $1', [made.id])).toEqual([{ price: 41000, available: true }])
  expect(await codeOf(rpc('save_product', { p_actor: ad.id, p: { ...p, name: 'test tonic' } }))).toBe('name_taken')
  expect(await codeOf(rpc('save_product', { p_actor: ad.id, p: { ...p, name: 'No Price', price: null } }))).toBe('invalid_amount')
  expect(await one('save_product', { p_actor: ad.id, p: { ...p, id: made.id, name: 'Tonic Coffee', price: 1 } })).toMatchObject({ id: made.id, name: 'Tonic Coffee' })
  expect((await cell('gmp', made.id)).price).toBe(41000)
  expect(await codeOf(rpc('save_product', { p_actor: ad.id, p: { ...p, id: 999999 } }))).toBe('not_found')
})
test('import_products updates by name, adds new items and categories, and keeps price history', async () => {
  const ad = await newStaff('admin'), mocha = await id('Mocha')
  await sql('update public.products set archived = true where id = $1', [mocha])
  const rows = JSON.stringify([{ category: 'coffee', name: 'mocha', price: 47000 }, { category: 'Seasonal', name: 'Pumpkin Latte', price: 52000 }])
  expect((await one('import_products', { p_actor: ad.id, p_rows: rows })).import_products).toEqual({ created: 1, updated: 1 })
  expect((await sql('select archived, name from public.products where id = $1', [mocha]))[0]).toEqual({ archived: false, name: 'Mocha' })
  expect(await sql('select distinct price from public.outlet_products where product_id = $1', [mocha])).toEqual([{ price: 47000 }])
  expect(await sql('select * from public.price_history where product_id = $1', [mocha])).toHaveLength(6)
  expect(await sql('select * from public.outlet_products where product_id = $1', [await id('Pumpkin Latte')])).toHaveLength(6)
  expect(await codeOf(rpc('import_products', { p_actor: (await newStaff('staff', ['gmp'])).id, p_rows: rows }))).toBe('forbidden')
  // One bad row: nothing of the list stays.
  const half = JSON.stringify([{ category: 'Half', name: 'Half Latte', price: 1000 }, { category: 'Half', name: 'Other', price: -1 }])
  expect(await codeOf(rpc('import_products', { p_actor: ad.id, p_rows: half }))).toBe('invalid_amount')
  expect(await sql("select 1 from public.categories where name = 'Half' union all select 1 from public.products where name = 'Half Latte'")).toEqual([])
})
test('the three holiday promos are seeded; paused and finished ones are hidden from the public', async () => {
  const q = 'select id, type, value, product_ids, starts_on, ends_on from public.promos order by id'
  await sql("update public.promos set ends_on = '2099-12-31'")
  expect(await as(anon, q)).toMatchObject([
    { type: 'percent', value: 20, product_ids: [], starts_on: '2026-12-23' },
    { type: 'buy_x_get_y', product_ids: [2017, 2018, 2102] },
    { type: 'second_cup', value: 50, product_ids: [2103, 2015], starts_on: '2027-01-01' }])
  await sql("update public.promos set active = false where type = 'percent'")
  await sql("update public.promos set starts_on = '2020-01-01', ends_on = '2020-01-02' where type = 'second_cup'")
  expect((await as(anon, q)).map((p) => p.type)).toEqual(['buy_x_get_y'])
  expect(await as(server, q)).toHaveLength(3)
})
test('a promo needs the numbers its type uses', async () => {
  const add = (cols: string, vals: string) => codeOf(sql(`insert into public.promos (name, starts_on, ends_on, ${cols}) values ('x', '2026-01-01', '2026-01-02', ${vals})`))
  expect(await add('type, value', "'percent', 101")).toMatch(/check constraint/)
  expect(await add('type, value', "'percent', null")).toMatch(/check constraint/)
  expect(await add('type, buy_qty', "'buy_x_get_y', 2")).toMatch(/check constraint/)
  expect(await add('type, value', "'member_price', 5000")).toMatch(/check constraint/) // needs products
  expect(await codeOf(sql("insert into public.promos (name, type, value, starts_on, ends_on) values ('x', 'percent', 5, '2026-01-02', '2026-01-01')"))).toMatch(/check constraint/)
})
