import { beforeEach, expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:54321' }) // these tests cover database mode

const getMember = vi.fn(), snapCreate = vi.fn(), rpc = vi.fn()
const updates: unknown[] = []
let tables: Record<string, { data: unknown; error: unknown }>
const chain = (t: string): Record<string, unknown> => {
  const c: Record<string, unknown> = {}
  for (const m of ['select', 'eq', 'is', 'order', 'update']) c[m] = (...a: unknown[]) => { if (m === 'update') updates.push(a[0]); return c }
  c.single = async () => tables[t]
  c.maybeSingle = async () => tables[t]
  c.then = (res: (v: unknown) => unknown) => Promise.resolve(tables[t]).then(res)
  return c
}
vi.mock('@/lib/auth', () => ({ getMember: () => getMember() }))
vi.mock('@/lib/midtrans', () => ({ snapCreate: (...a: unknown[]) => snapCreate(...a) }))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: { rpc: (...a: unknown[]) => rpc(...a), from: (t: string) => chain(t) } }))
vi.mock('@/lib/supabase/server', () => ({
  supabaseServer: async () => ({ from: (t: string) => chain('cat:' + t) }),
}))

import { placeOrder, priceBagAction } from '@/app/(site)/checkout/actions'

const member = { userId: 'u1', code: 'c', name: 'Ann', email: null, phone: '+6281234567890', birthday: null }
const line = { key: 'k', productId: 2002, qty: 1, options: [], note: '', free: false, seenUnitPrice: 42000 }
const input = { outlet: 'gmp', service: 'take_away', lines: [line], pickupName: 'Ann', pickupPhone: '081234567890', pickupAt: null, payment: 'gateway', seenTotal: 42000, seenPoints: 0,
  idempotencyKey: '3f1b2c4e-5a6d-4e8f-9a0b-1c2d3e4f5a6b' }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-16T03:00:00Z'))
  process.env.NEXT_PUBLIC_SITE_URL = 'https://ee.test'
  getMember.mockReset().mockResolvedValue({ kind: 'member', member })
  snapCreate.mockReset().mockResolvedValue({ token: 'tok', redirectUrl: 'https://pay/x' })
  rpc.mockReset().mockImplementation(async (fn: string) =>
    fn === 'member_balance' ? { data: [{ balance: 0 }], error: null } : { data: { id: 'o1', ref: 'EE-GMP-1216-001', status: 'awaiting_payment' }, error: null })
  updates.length = 0
  tables = {
    'cat:outlets': { data: { id: 'gmp', name: 'GMP', open_time: '08:00', close_time: '22:00', slot_minutes: 15, lead_minutes: 20 }, error: null },
    'cat:outlet_products': { data: [{ price: 42000, available: true, ingredient_cost: null,
      product: { id: 2002, name: 'Americano', kind: 'drink', archived: false, drink_profile: null, option_groups: [] } }], error: null },
    'cat:settings': { data: { earn_rate: 10000, points_divisor: 300, service_fee: 0, tiers: [], stamp_goal: 10 }, error: null },
    'cat:promos': { data: [], error: null },
    orders: { data: null, error: null },
    payments: { data: { id: 'pay1', redirect_url: null }, error: null },
  }
})

test('non-member -> login, nothing read', async () => {
  getMember.mockResolvedValue({ kind: 'anon' })
  expect(await placeOrder(input)).toEqual({ ok: false, error: 'login' })
  expect(rpc).not.toHaveBeenCalled()
})
test('schema failure -> bad_request', async () => {
  expect(await placeOrder({ ...input, lines: [] })).toEqual({ ok: false, error: 'bad_request' })
  expect(await placeOrder({ ...input, service: undefined })).toEqual({ ok: false, error: 'bad_request' })
})
test('create_order error code is passed through', async () => {
  rpc.mockImplementation(async (fn: string) => fn === 'member_balance' ? { data: [{ balance: 0 }], error: null } : { data: null, error: { message: 'insufficient_points' } })
  expect(await placeOrder(input)).toEqual({ ok: false, error: 'insufficient_points' })
})
test('gateway: snapCreate with finishUrl, payment row updated, redirectUrl returned', async () => {
  expect(await placeOrder(input)).toEqual({ ok: true, ref: 'EE-GMP-1216-001', redirectUrl: 'https://pay/x' })
  expect(snapCreate).toHaveBeenCalledWith(expect.objectContaining({ paymentId: 'pay1', amount: 42000, finishUrl: 'https://ee.test/orders/EE-GMP-1216-001' }))
  expect(updates).toEqual([{ snap_token: '' }, { snap_token: 'tok', redirect_url: 'https://pay/x' }])
  expect(rpc).toHaveBeenCalledWith('create_order', { p: expect.objectContaining({ total: 42000, member_id: 'u1', pickup_phone: '+6281234567890' }) })
})
test('two taps at once: the one that comes second leaves the payment and the order alone', async () => {
  tables.payments = { data: null, error: null } // the mark is already taken
  expect(await placeOrder(input)).toEqual({ ok: true, ref: 'EE-GMP-1216-001' })
  expect(snapCreate).not.toHaveBeenCalled()
  expect(rpc).not.toHaveBeenCalledWith('set_order_status', expect.anything())
})
test('a running promo is worked out by the server and shown in the bag', async () => {
  tables['cat:promos'] = { data: [{ id: 1, name: 'Diskon', title: 'Christmas', type: 'percent', value: 20, buy_qty: null, get_qty: null, product_ids: [], outlet_id: null,
    starts_on: '2026-12-16', ends_on: '2026-12-16', active: true }], error: null }
  expect(await priceBagAction({ outlet: 'gmp', lines: [{ ...line, qty: 2 }] })).toMatchObject({ subtotal: 84000, promo: { id: 1, name: 'Christmas' }, promoDiscount: 16800, total: 67200, pointsEarned: 6 })
  await placeOrder({ ...input, seenTotal: 33600 })
  expect(rpc).toHaveBeenCalledWith('create_order', { p: expect.objectContaining({ promo_id: 1, promo_discount: 8400, total: 33600, service: 'take_away' }) })
})
test('oat milk sold out at this outlet: the choice is gone from every drink', async () => {
  const drink = (available: boolean) => ({ data: [
    { price: 9000, available, ingredient_cost: null, product: { id: 2027, name: 'Oat Milk (Additional)', kind: 'food', archived: false, drink_profile: null, option_groups: [] } },
    { price: 42000, available: true, ingredient_cost: null, product: { id: 2002, name: 'Latte', kind: 'drink', archived: false, drink_profile: { temps: 'hot', sugar: false, ice: false, milk: true }, option_groups: [] } }], error: null })
  const oat = { ...line, options: [{ group: 'Milk', choice: 'Oat Milk', price: 9000 }], seenUnitPrice: 51000 }
  tables['cat:outlet_products'] = drink(true)
  expect(await placeOrder({ ...input, lines: [oat], seenTotal: 51000 })).toMatchObject({ ok: true })
  tables['cat:outlet_products'] = drink(false)
  expect(await placeOrder({ ...input, lines: [oat] })).toEqual({ ok: false, error: 'bad_options' })
  expect(await placeOrder({ ...input, lines: [{ ...oat, options: [{ group: 'Milk', choice: 'Regular Milk', price: 0 }], seenUnitPrice: 42000 }] })).toMatchObject({ ok: true })
})
test('counter: no snapCreate', async () => {
  rpc.mockImplementation(async (fn: string) => fn === 'member_balance' ? { data: [{ balance: 0 }], error: null } : { data: { id: 'o1', ref: 'R', status: 'received' }, error: null })
  expect(await placeOrder({ ...input, payment: 'counter' })).toEqual({ ok: true, ref: 'R' })
  expect(snapCreate).not.toHaveBeenCalled()
})
test('snapCreate throws -> payment_unavailable', async () => {
  snapCreate.mockRejectedValue(new Error('midtrans snap 500'))
  expect(await placeOrder(input)).toEqual({ ok: false, error: 'payment_unavailable' })
  expect(rpc).toHaveBeenCalledWith('set_order_status', { p_actor: 'u1', p_order: 'o1', p_to: 'cancelled' })
})
test('retry with an existing key returns the stored order, even if balance/hours changed', async () => {
  tables.orders = { data: { id: 'o1', ref: 'EE-GMP-1216-001', status: 'awaiting_payment' }, error: null }
  tables.payments = { data: { redirect_url: 'https://pay/stored' }, error: null }
  vi.setSystemTime(new Date('2026-12-15T22:50:00Z')) // closed now
  expect(await placeOrder(input)).toEqual({ ok: true, ref: 'EE-GMP-1216-001', redirectUrl: 'https://pay/stored' })
  expect(rpc).not.toHaveBeenCalled()
  expect(snapCreate).not.toHaveBeenCalled()
  tables.orders = { data: { id: 'o1', ref: 'R', status: 'received' }, error: null }
  expect(await placeOrder(input)).toEqual({ ok: true, ref: 'R' })
})
test('gateway order with total 0 -> no snapCreate', async () => {
  rpc.mockImplementation(async (fn: string) => fn === 'member_balance' ? { data: [{ balance: 0 }], error: null } : { data: { id: 'o1', ref: 'R', status: 'received' }, error: null })
  tables['cat:outlet_products'] = { data: [{ price: 0, available: true, ingredient_cost: null,
    product: { id: 2002, name: 'Americano', kind: 'drink', archived: false, drink_profile: null, option_groups: [] } }], error: null }
  expect(await placeOrder({ ...input, lines: [{ ...line, seenUnitPrice: 0 }], seenTotal: 0 })).toEqual({ ok: true, ref: 'R' })
  expect(snapCreate).not.toHaveBeenCalled()
})
test('client price is never trusted: stale seenUnitPrice -> changed, no order', async () => {
  const r = await placeOrder({ ...input, lines: [{ ...line, seenUnitPrice: 1 }] })
  expect(r).toMatchObject({ ok: false, error: 'changed', notices: [{ kind: 'price_changed', to: 42000 }] })
  expect(rpc).not.toHaveBeenCalledWith('create_order', expect.anything())
})
test('priceBagAction prices and reports points, writes nothing', async () => {
  expect(await priceBagAction({ outlet: 'gmp', lines: [{ ...line, qty: 2, seenUnitPrice: 42000 }] })).toMatchObject({ subtotal: 84000, total: 84000, pointsEarned: 8 })
  expect(rpc).not.toHaveBeenCalled()
})
