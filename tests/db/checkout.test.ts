import { randomUUID } from 'node:crypto'
import { beforeEach, expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://api.test'; process.env.NEXT_PUBLIC_SITE_URL = 'https://ee.test' })
import { api } from './api'
import { anon, balance, newMember, sql, type Who } from './helpers'

// Checkout from the button to the database: the real action, the real queries, the real rights. Only Midtrans is played by us.
let me: Who = anon
const snap = vi.fn()
vi.mock('@/lib/midtrans', async (o) => ({ ...(await o<object>()), snapCreate: (...a: unknown[]) => snap(...a) }))
vi.mock('@/lib/supabase/admin', async () => ({ supabaseAdmin: (await import('./api')).api() }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => api(me) }))
import { placeOrder, priceBagAction } from '@/app/(site)/checkout/actions'
import { flatItems } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'

const LATTE = [{ group: 'Temperature', choice: 'Hot', price: 0 }, { group: 'Sweetness', choice: 'Regular Sugar', price: 0 }, { group: 'Milk', choice: 'Oat Milk', price: 9000 }]
const latte = { key: 'a', productId: 2003, qty: 2, options: LATTE, note: '', free: false, seenUnitPrice: 51000 }
const order = (o = {}) => ({ outlet: 'gmp', service: 'dine_in', lines: [latte], pickupName: 'Ann', pickupPhone: '081234567890', pickupAt: null, payment: 'gateway', idempotencyKey: randomUUID(), seenTotal: 102000, seenPoints: 0, ...o })
const row = async (uid: string) => (await sql('select * from orders where member_id = $1 order by created_at desc', [uid]))

beforeEach(async () => {
  snap.mockReset().mockImplementation(async () => { await new Promise((r) => setTimeout(r, 30)); return { token: 'tok', redirectUrl: 'https://pay/' + randomUUID() } })
  await sql('update promos set active = false')
})

test('a gateway order: stored as priced, one payment with its link', async () => {
  const m = await newMember(); me = m.who
  const r = await placeOrder(order())
  expect(r).toMatchObject({ ok: true, redirectUrl: expect.stringMatching(/^https:\/\/pay/) })
  const [o] = await row(m.id)
  expect(o).toMatchObject({ service: 'dine_in', subtotal: 102000, total: 102000, status: 'awaiting_payment', promo_id: null })
  expect((await sql('select amount, snap_token from payments where order_id = $1', [o.id]))).toEqual([{ amount: 102000, snap_token: 'tok' }])
})
test('two taps at the same moment: one order, one payment, nothing cancelled', async () => {
  const m = await newMember(); me = m.who
  const i = order(), r = await Promise.all([placeOrder(i), placeOrder(i), placeOrder(i)])
  expect(new Set(r.map((x) => (x.ok ? x.ref : x.error))).size).toBe(1)
  expect(snap).toHaveBeenCalledTimes(1)
  expect(await row(m.id)).toMatchObject([{ status: 'awaiting_payment' }])
})
test('payment cannot start: the order is cancelled and the points come back', async () => {
  const m = await newMember({ points: 100 }); me = m.who
  await sql("update outlet_products set ingredient_cost = 13500 where outlet_id = 'gmp' and product_id = 2003")
  snap.mockReset().mockRejectedValue(new Error('midtrans snap 500'))
  const free = { ...latte, key: 'f', free: true, qty: 1, seenUnitPrice: 9000 }
  expect(await placeOrder(order({ lines: [free], seenTotal: 9000, seenPoints: 45 }))).toEqual({ ok: false, error: 'payment_unavailable' })
  expect(await row(m.id)).toMatchObject([{ status: 'cancelled', points_used: 45, total: 9000 }])
  expect(await balance(m.id)).toMatchObject({ balance: 100 })
  await sql("update outlet_products set ingredient_cost = null where outlet_id = 'gmp' and product_id = 2003")
})
test('the promo of today: same numbers in the bag, on the order and in the database', async () => {
  const [p] = await sql(`insert into promos (name, title, type, value, starts_on, ends_on) values ('Diskon', 'Christmas', 'percent', 20,
    (now() at time zone 'Asia/Jakarta')::date, (now() at time zone 'Asia/Jakarta')::date) returning id`)
  const m = await newMember(); me = anon
  expect(await priceBagAction({ outlet: 'gmp', lines: [latte] })).toMatchObject({ promo: { id: p.id, name: 'Christmas' }, promoDiscount: 20400, total: 81600 })
  me = m.who
  expect(await placeOrder(order({ payment: 'counter', seenTotal: 81600 }))).toMatchObject({ ok: true })
  expect(await row(m.id)).toMatchObject([{ promo_id: p.id, promo_name: 'Christmas', promo_discount: 20400, total: 81600, status: 'received' }])
})
test('the customer never pays more than the screen showed: a promo that ended, a new fee, more points', async () => {
  const m = await newMember({ points: 100 }); me = m.who
  const changed = { ok: false, error: 'changed', notices: [] }
  expect(await placeOrder(order({ seenTotal: 81600 }))).toEqual(changed) // seen with 20% off, which is over now
  await sql('update settings set service_fee = 5000')
  expect(await placeOrder(order())).toEqual(changed)
  await sql('update settings set service_fee = 0')
  await sql("update outlet_products set ingredient_cost = 15000 where outlet_id = 'gmp' and product_id = 2003")
  const free = { ...latte, key: 'f', free: true, qty: 1, seenUnitPrice: 9000 }
  expect(await placeOrder(order({ lines: [free], seenTotal: 9000, seenPoints: 45 }))).toEqual(changed) // 50 points now
  expect(await row(m.id)).toEqual([])
  expect(await placeOrder(order({ lines: [free], seenTotal: 9000, seenPoints: 50 }))).toMatchObject({ ok: true })
  await sql("update outlet_products set ingredient_cost = null where outlet_id = 'gmp' and product_id = 2003")
})
test('oat milk is never free by accident: another name keeps its price, an archived one is no longer a choice', async () => {
  me = (await newMember()).who
  await sql("update products set name = 'Oat Milk' where id = 2027")
  expect(await placeOrder(order())).toMatchObject({ ok: true })
  const cheap = { ...latte, options: LATTE.map((o) => ({ ...o, price: 0 })), seenUnitPrice: 42000 }
  expect(await placeOrder(order({ lines: [cheap], seenTotal: 84000 }))).toEqual({ ok: false, error: 'bad_options' })
  await sql('update products set archived = true where id = 2027')
  expect(await placeOrder(order())).toEqual({ ok: false, error: 'bad_options' })
  await sql("update products set archived = false, name = 'Oat Milk (Additional)' where id = 2027")
})
test('oat milk sold out at one outlet: no longer a choice there, still one at the others', async () => {
  me = (await newMember()).who
  const milks = async (outlet: string) => flatItems((await loadMenuPage(outlet))!.menu).find((i) => i.id === 2003)!.groups.find((g) => g.name === 'Milk')!.choices.map((c) => c.name)
  await sql("update outlet_products set available = false where outlet_id = 'gmp' and product_id = 2027")
  expect(await milks('gmp')).toEqual(['Regular Milk'])
  expect(await placeOrder(order())).toEqual({ ok: false, error: 'bad_options' })
  const plain = { ...latte, options: LATTE.map((o) => (o.group === 'Milk' ? { ...o, choice: 'Regular Milk', price: 0 } : o)), seenUnitPrice: 42000 }
  expect(await placeOrder(order({ lines: [plain], seenTotal: 84000 }))).toMatchObject({ ok: true })
  expect(await milks('tri')).toEqual(['Regular Milk', 'Oat Milk'])
  expect(await placeOrder(order({ outlet: 'tri' }))).toMatchObject({ ok: true })
  await sql("update outlet_products set available = true where outlet_id = 'gmp' and product_id = 2027")
})
test('a guest, a sold-out item and an outlet that is switched off', async () => {
  me = anon
  expect(await placeOrder(order())).toEqual({ ok: false, error: 'login' })
  const m = await newMember(); me = m.who
  await sql("update outlet_products set available = false where outlet_id = 'tri' and product_id = 2003")
  expect(await placeOrder(order({ outlet: 'tri' }))).toMatchObject({ ok: false, error: 'changed', notices: [{ kind: 'sold_out' }] })
  await sql("update outlets set active = false where id = 'feb'")
  await expect(placeOrder(order({ outlet: 'feb' }))).rejects.toThrow()
  expect(await row(m.id)).toEqual([])
  await sql("update outlets set active = true where id = 'feb'")
  await sql("update outlet_products set available = true where outlet_id = 'tri' and product_id = 2003")
})
