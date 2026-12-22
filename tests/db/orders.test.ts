import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { anon, as, balance, codeOf, newMember, newStaff, one, rpc, sql, type Who } from './helpers'

type Item = { product_id: number; name: string; qty: number; unit_price: number; options: object[]; note: string; is_free: boolean; points_cost: number }
const item = (o: Partial<Item> = {}): Item => ({ product_id: 2003, name: 'Latte', qty: 1, unit_price: 87000, options: [], note: '', is_free: false, points_cost: 0, ...o })
const payload = (member: string, o: Record<string, unknown> = {}) => {
  const items = (o.items as Item[]) ?? [item()]
  const subtotal = (o.subtotal as number) ?? items.reduce((s, i) => s + i.qty * i.unit_price, 0)
  const promo = (o.promo_discount as number) ?? 0, fee = (o.fee as number) ?? 0
  return { member_id: member, outlet_id: 'gmp', idempotency_key: randomUUID(), service: 'take_away', pickup_name: 'Ann', pickup_phone: '+6281234567890', pickup_at: null,
    payment_method: 'gateway', subtotal, member_discount: 0, promo_id: null, promo_name: null, promo_discount: promo, fee, total: subtotal - promo + fee,
    points_used: items.reduce((s, i) => s + i.qty * i.points_cost, 0), ...o, items }
}
const create = (p: object) => one('create_order', { p })
const free = item({ unit_price: 0, is_free: true, points_cost: 45 })
const move = (actor: string | null, order: string, to: string, receipt?: string) => one('set_order_status', { p_actor: actor, p_order: order, p_to: to, ...(receipt ? { p_receipt_no: receipt } : {}) })
const steps = async (actor: string, order: string, ...to: string[]) => { let r; for (const t of to) r = await move(actor, order, t); return r! }
const payment = async (order: string) => (await sql('select * from public.payments where order_id = $1', [order]))[0]
const pay = async (order: string, status: string, amount: number) => one('apply_payment', { p_payment: (await payment(order)).id, p_status: status, p_amount: amount, p_transaction_id: 'tx', p_payment_type: 'qris', p_raw: { transaction_status: status } })
const events = (order: string) => sql('select status, by from public.order_events where order_id = $1 order by id', [order])
const fresh = async (order: string) => (await sql('select * from public.orders where id = $1', [order]))[0]

test('gateway order: number per outlet per day, payment row, same key gives the same order', async () => {
  const m = await newMember(), p = payload(m.id, { outlet_id: 'sem' })
  const a = await create(p), b = await create(payload(m.id, { outlet_id: 'sem' }))
  expect(a).toMatchObject({ status: 'awaiting_payment', payment_status: 'pending', total: 87000, service: 'take_away' })
  expect(a.ref).toMatch(/^EE-SEM-\d{4}-001$/)
  expect(b.ref).toMatch(/^EE-SEM-\d{4}-002$/)
  expect(await payment(a.id)).toMatchObject({ amount: 87000, status: 'pending' })
  expect((await create(p)).id).toBe(a.id)
  expect(await events(a.id)).toEqual([{ status: 'awaiting_payment', by: m.id }])
  expect(await sql('select name, qty, unit_price from public.order_items where order_id = $1', [a.id])).toEqual([{ name: 'Latte', qty: 1, unit_price: 87000 }])
})
test('the number keeps growing past 999 and may repeat a year later', async () => {
  const m = await newMember()
  await sql("insert into public.order_counters values ('feb', (now() at time zone 'Asia/Jakarta')::date, 1003)")
  const o = await create(payload(m.id, { outlet_id: 'feb' }))
  expect(o.ref).toMatch(/^EE-FEB-\d{4}-1004$/)
  await sql("update public.orders set day = day - 365 where id = $1", [o.id])
  await sql("update public.order_counters set n = 1003 where outlet_id = 'feb'")
  expect((await create(payload(m.id, { outlet_id: 'feb' }))).ref).toBe(o.ref)
})
test('the same checkout sent twice at once makes one order', async () => {
  const m = await newMember(), p = payload(m.id)
  const [a, b] = await Promise.all([create(p), create(p)])
  expect(a.id).toBe(b.id)
})
test('points are held, refused when short, and returned on cancel', async () => {
  expect(await codeOf(create(payload((await newMember({ points: 40 })).id, { items: [item(), free] })))).toBe('insufficient_points')
  const m = await newMember({ points: 50 }), o = await create(payload(m.id, { items: [item(), free] }))
  expect(await balance(m.id)).toMatchObject({ balance: 5 })
  expect(await move(m.id, o.id, 'cancelled')).toMatchObject({ status: 'cancelled' })
  expect(await balance(m.id)).toMatchObject({ balance: 50, lifetime: 50 })
})
test('the same points cannot pay for two orders at once', async () => {
  const m = await newMember({ points: 50 })
  const r = await Promise.all([1, 2, 3].map(() => codeOf(create(payload(m.id, { items: [item(), free] })))))
  expect(r.sort()).toEqual(['insufficient_points', 'insufficient_points', 'ok'])
  expect(await balance(m.id)).toMatchObject({ balance: 5 })
})
test('an order that costs nothing is received and paid without a payment row', async () => {
  const m = await newMember({ points: 50 }), o = await create(payload(m.id, { items: [free] }))
  expect(o).toMatchObject({ status: 'received', payment_status: 'paid', total: 0 })
  expect(await payment(o.id)).toBeUndefined()
})
test('amounts that do not add up are refused', async () => {
  const m = await newMember()
  expect(await codeOf(create(payload(m.id, { total: 1 })))).toMatch(/check constraint/)
  expect(await codeOf(create(payload(m.id, { subtotal: 50000, total: 50000 })))).toBe('amount_mismatch')
  expect(await codeOf(create(payload(m.id, { points_used: 1 })))).toBe('amount_mismatch')
  expect(await codeOf(create(payload(m.id, { subtotal: 92000, member_discount: 5000, promo_discount: 1000, total: 86000 })))).toMatch(/check constraint/) // one offer per order
  expect(await codeOf(create(payload(m.id, { service: null })))).toMatch(/null value/)
  expect(await codeOf(create(payload(m.id, { items: [item({ qty: 21 })] })))).toMatch(/check constraint/)
  expect(await create(payload(m.id, { promo_id: 1, promo_name: '20% off', promo_discount: 17400 }))).toMatchObject({ total: 69600, promo_name: '20% off' })
})
test('the same paid notification twice at once is counted once', async () => {
  const m = await newMember(), o = await create(payload(m.id))
  await Promise.all([pay(o.id, 'paid', 87000), pay(o.id, 'paid', 87000)])
  expect((await events(o.id)).filter((e) => e.status === 'received')).toEqual([{ status: 'received', by: 'midtrans' }])
  expect(await fresh(o.id)).toMatchObject({ status: 'received', payment_status: 'paid' })
})
test('payment problems: wrong amount, unknown payment, expiry, late and out-of-order notices', async () => {
  const m = await newMember({ points: 50 }), o = await create(payload(m.id, { items: [item(), free] }))
  expect(await codeOf(pay(o.id, 'paid', 86000))).toBe('amount_mismatch')
  expect(await codeOf(rpc('apply_payment', { p_payment: randomUUID(), p_status: 'paid', p_amount: 1, p_transaction_id: 'x', p_payment_type: 'x', p_raw: {} }))).toBe('not_found')
  expect(await pay(o.id, 'expired', 87000)).toMatchObject({ status: 'cancelled', payment_status: 'expired' })
  expect(await balance(m.id)).toMatchObject({ balance: 50 })
  // The customer paid just before the deadline and the notice came late: keep it cancelled, show that a refund is due.
  expect(await pay(o.id, 'paid', 87000)).toMatchObject({ status: 'cancelled', payment_status: 'paid' })
  expect(await pay(o.id, 'pending', 87000)).toMatchObject({ payment_status: 'paid' })
  expect(await pay(o.id, 'expired', 87000)).toMatchObject({ payment_status: 'paid' })
  expect((await payment(o.id)).status).toBe('paid')
})
test('pay at the counter: completed earns floor((total - fee) / 10000)', async () => {
  const m = await newMember({ points: 0 }), s = await newStaff('staff', ['gmp'])
  const o = await create(payload(m.id, { payment_method: 'counter', fee: 4000 }))
  expect(o).toMatchObject({ status: 'received', payment_status: 'pending', total: 91000 })
  expect(await steps(s.id, o.id, 'confirmed', 'preparing', 'ready', 'completed')).toMatchObject({ status: 'completed', payment_status: 'paid', points_earned: 8, tier_at_completion: 'Bronze' })
  expect(await balance(m.id)).toMatchObject({ balance: 8, stamps: 0 })
  expect((await events(o.id)).map((e) => e.status)).toEqual(['received', 'confirmed', 'preparing', 'ready', 'completed'])
})
test('a till receipt typed at pick-up cannot be stamped again', async () => {
  const m = await newMember({ points: 0 }), s = await newStaff('staff', ['gmp']), no = 'A-' + randomUUID().slice(0, 8).toUpperCase()
  const ready = async () => { const o = await create(payload(m.id, { payment_method: 'counter' })); await steps(s.id, o.id, 'confirmed', 'preparing', 'ready'); return o.id as string }
  await move(s.id, await ready(), 'completed', no)
  expect(await codeOf(rpc('save_receipt', { p_actor: s.id, p_member: m.id, p_outlet: 'gmp', p_receipt_no: no, p_amount: 87000, p_drinks: 1 }))).toBe('receipt_used')
  const second = await ready()
  expect(await codeOf(move(s.id, second, 'completed', no))).toBe('receipt_used')
  expect(await codeOf(move(s.id, second, 'completed', 'a b'))).toBe('invalid_receipt')
  expect(await fresh(second)).toMatchObject({ status: 'ready', points_earned: 0 })
  expect(await balance(m.id)).toMatchObject({ balance: 8 })
})
test('a refund takes back earned points and returns used ones, once', async () => {
  const m = await newMember({ points: 50 }), s = await newStaff('staff', ['gmp']), boss = await newStaff('admin'), o = await create(payload(m.id, { items: [item(), free] }))
  await pay(o.id, 'paid', 87000)
  await steps(s.id, o.id, 'confirmed', 'preparing', 'ready', 'completed')
  expect(await balance(m.id)).toMatchObject({ balance: 13 })
  expect(await move(boss.id, o.id, 'refunded')).toMatchObject({ status: 'refunded', payment_status: 'refunded' })
  expect(await balance(m.id)).toMatchObject({ balance: 50 })
  expect((await payment(o.id)).status).toBe('refunded')
  expect(await codeOf(move(boss.id, o.id, 'refunded'))).toBe('invalid_transition')
})
test('a paid order cancelled by staff waits for its refund', async () => {
  const m = await newMember({ points: 50 }), s = await newStaff('staff', ['gmp']), boss = await newStaff('admin'), o = await create(payload(m.id, { items: [item(), free] }))
  await pay(o.id, 'paid', 87000)
  expect(await move(s.id, o.id, 'cancelled')).toMatchObject({ status: 'cancelled', payment_status: 'paid' })
  expect(await move(boss.id, o.id, 'refunded')).toMatchObject({ status: 'refunded' })
  expect(await balance(m.id)).toMatchObject({ balance: 50 })
  const unpaid = await create(payload(m.id, { payment_method: 'counter' }))
  await move(s.id, unpaid.id, 'cancelled')
  expect(await codeOf(move(boss.id, unpaid.id, 'refunded'))).toBe('invalid_transition')
})
test('who may move an order', async () => {
  const m = await newMember(), other = await newMember(), s = await newStaff('staff', ['gmp']), tri = await newStaff('staff', ['tri']), ad = await newStaff('admin')
  const o = await create(payload(m.id))
  expect(await codeOf(move(s.id, o.id, 'received'))).toBe('invalid_transition') // only a payment does that
  await pay(o.id, 'paid', 87000)
  expect(await codeOf(move(m.id, o.id, 'cancelled'))).toBe('forbidden') // paid: the outlet decides
  expect(await codeOf(move(m.id, o.id, 'completed'))).toBe('forbidden')
  expect(await codeOf(move(other.id, o.id, 'cancelled'))).toBe('forbidden')
  expect(await codeOf(move(tri.id, o.id, 'confirmed'))).toBe('forbidden')
  expect(await codeOf(move(null, o.id, 'confirmed'))).toBe('forbidden')
  expect(await codeOf(move(s.id, o.id, 'ready'))).toBe('invalid_transition')
  expect(await codeOf(move(ad.id, o.id, 'confirmed'))).toBe('ok')
  expect(await codeOf(move(s.id, randomUUID(), 'confirmed'))).toBe('not_found')
  const counter = await create(payload(m.id, { payment_method: 'counter' }))
  expect(await codeOf(move(m.id, counter.id, 'cancelled'))).toBe('ok')
})
test('two staff press the same button at once: one wins', async () => {
  const m = await newMember(), s = await newStaff('staff', ['gmp']), o = await create(payload(m.id, { payment_method: 'counter' }))
  const r = await Promise.all([codeOf(move(s.id, o.id, 'confirmed')), codeOf(move(s.id, o.id, 'confirmed'))])
  expect(r.sort()).toEqual(['invalid_transition', 'ok'])
})
test('orders are visible to their owner and outlet only', async () => {
  const a = await newMember(), b = await newMember(), s = await newStaff('staff', ['gmp']), tri = await newStaff('staff', ['tri'])
  const o = await create(payload(a.id))
  const sees = async (who: Who) => (await Promise.all(['orders where id', 'order_items where order_id', 'order_events where order_id', 'payments where order_id'].map((t) => as(who, `select * from public.${t} = $1`, [o.id])))).map((r) => r.length)
  expect(await sees(a.who)).toEqual([1, 1, 1, 0])
  expect(await sees(b.who)).toEqual([0, 0, 0, 0])
  expect(await sees(s.who)).toEqual([1, 1, 1, 1])
  expect(await sees(tri.who)).toEqual([0, 0, 0, 0])
  expect(await codeOf(sees(anon))).toMatch(/permission denied/)
})
test('outlet_queue counts the drinks still to be made', async () => {
  const m = await newMember(), s = await newStaff('admin')
  const at = (o: object = {}) => create(payload(m.id, { outlet_id: 'moi', payment_method: 'counter', ...o }))
  const queue = async (who: Who = anon) => (await rpc('outlet_queue', { p_outlet: 'moi' }, who))[0].outlet_queue
  expect(await queue()).toBe(0)
  await at({ items: [item({ qty: 2 }), item({ product_id: 2048, name: 'French Fries' })] })
  await steps(s.id, (await at({ items: [item({ product_id: 2002, name: 'Americano' })] })).id, 'confirmed', 'preparing')
  expect(await queue()).toBe(3)
  await at({ payment_method: 'gateway' }) // not paid yet
  await at({ pickup_at: new Date(Date.now() + 3600_000).toISOString() })
  await at({ outlet_id: 'tng' })
  await steps(s.id, (await at()).id, 'confirmed', 'preparing', 'ready')
  await move(s.id, (await at()).id, 'cancelled')
  await sql("update public.orders set day = day - 1 where id = $1", [(await at()).id])
  expect(await queue()).toBe(3)
})
test('product_pairs: the chosen pair first, then what is bought together, only what is on sale', async () => {
  const m = await newMember(), s = await newStaff('admin')
  const buy = async (...ids: number[]) => {
    const o = await create(payload(m.id, { outlet_id: 'tng', payment_method: 'counter', items: ids.map((id) => item({ product_id: id, name: String(id) })) }))
    await steps(s.id, o.id, 'confirmed', 'preparing', 'ready', 'completed')
  }
  await buy(2017, 2048); await buy(2017, 2048); await buy(2017, 2049); await buy(2017, 2050); await buy(2017, 2051)
  await sql('update public.products set pair_product_id = 2056 where id = 2017')
  const pairs = async (who: Who = anon) => (await rpc('product_pairs', { p_outlet: 'tng', p_product: 2017 }, who)).map((r) => r.product_pairs)
  expect(await pairs()).toHaveLength(3)
  expect((await pairs()).slice(0, 2)).toEqual([2056, 2048])
  await sql("update public.outlet_products set available = false where outlet_id = 'tng' and product_id in (2056, 2048)")
  expect(await pairs()).toEqual([2049, 2050, 2051])
})
test('an account with an open order cannot be erased; afterwards its orders no longer name anyone', async () => {
  const m = await newMember(), s = await newStaff('admin'), o = await create(payload(m.id, { payment_method: 'counter', items: [item({ note: 'For Ann' })] }))
  expect(await codeOf(rpc('anonymize_member', { p_member: m.id }))).toBe('open_orders')
  await steps(s.id, o.id, 'confirmed', 'preparing', 'ready', 'completed')
  await rpc('anonymize_member', { p_member: m.id })
  expect(await fresh(o.id)).toMatchObject({ pickup_name: '', pickup_phone: '', total: 87000 })
  expect((await sql('select note from public.order_items where order_id = $1', [o.id]))[0].note).toBe('')
  // What Midtrans told us can name the customer too.
  const n = await newMember(), g = await create(payload(n.id))
  await pay(g.id, 'paid', 87000); await steps(s.id, g.id, 'confirmed', 'preparing', 'ready', 'completed')
  expect((await payment(g.id)).last_notification).not.toBeNull()
  await rpc('anonymize_member', { p_member: n.id })
  expect(await payment(g.id)).toMatchObject({ status: 'paid', last_notification: null })
})
test('a bank takes a settled payment back: the order shows unpaid and cannot be completed', async () => {
  const m = await newMember(), s = await newStaff('staff', ['gmp']), o = await create(payload(m.id))
  await pay(o.id, 'paid', 87000)
  await steps(s.id, o.id, 'confirmed', 'preparing', 'ready')
  expect(await pay(o.id, 'failed', 87000)).toMatchObject({ status: 'ready', payment_status: 'failed' })
  expect(await codeOf(move(s.id, o.id, 'completed'))).toBe('not_paid')
  expect(await move(s.id, o.id, 'cancelled')).toMatchObject({ status: 'cancelled', payment_status: 'failed' })
})
