import { createHash, randomUUID } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
vi.hoisted(() => { Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: 'http://api.test', NEXT_PUBLIC_SITE_URL: 'https://ee.test', MIDTRANS_SERVER_KEY: 'SB-test', CRON_SECRET: 'cron-secret' }) })
import { api } from './api'
import { anon, balance, newMember, newStaff, one, sql, type Who } from './helpers'

// From paying to the order board, with only Midtrans played by us: `bank` is what its status API answers per payment.
let me: Who = anon
const bank = new Map<string, Record<string, string> | 'down'>()
vi.mock('@/lib/supabase/admin', async () => ({ supabaseAdmin: (await import('./api')).api() }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => api(me, { page: true }) }))
vi.mock('next/navigation', async (o) => ({ ...(await o<object>()), redirect: (to: string) => { throw new Error('redirect ' + to) } }))
import { placeOrder } from '@/app/(site)/checkout/actions'
import { cancelOrder } from '@/app/(site)/orders/actions'
import { GET as cron } from '@/app/api/cron/expire-orders/route'
import { POST as notify } from '@/app/api/payments/midtrans/notify/route'
import { loadMyOrder, loadMyOrders } from '@/lib/orders'

beforeEach(async () => {
  bank.clear()
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/snap/v1/transactions')) return Response.json({ token: 't', redirect_url: 'https://pay/' + JSON.parse(String(init!.body)).transaction_details.order_id })
    const s = bank.get(url.split('/').at(-2)!)
    if (s === 'down') return new Response('busy', { status: 500 })
    return Response.json(s ?? { status_code: '404', status_message: "Transaction doesn't exist." })
  }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await sql('update promos set active = false')
})
afterEach(() => vi.unstubAllGlobals())

const latte = { key: 'a', productId: 2048, qty: 1, options: [], note: '', free: false, seenUnitPrice: 0 }
async function order(o: { payment?: 'gateway' | 'counter'; points?: number } = {}) {
  const m = await newMember({ points: o.points ?? 0 }); me = m.who
  const [p] = await sql("select price from outlet_products where outlet_id = 'gmp' and product_id = 2048")
  const r = await placeOrder({ outlet: 'gmp', service: 'take_away', lines: [{ ...latte, seenUnitPrice: p.price }], pickupName: 'Ann', pickupPhone: '081234567890', pickupAt: null,
    payment: o.payment ?? 'gateway', idempotencyKey: randomUUID(), seenTotal: p.price, seenPoints: 0 })
  if (!r.ok) throw new Error(r.error)
  const [x] = await sql('select o.id, y.id as pay, o.total from orders o left join payments y on y.order_id = o.id where o.member_id = $1', [m.id])
  return { m, ref: r.ref, id: x.id as string, pay: x.pay as string, total: x.total as number }
}
type Placed = Awaited<ReturnType<typeof order>>
const says = (o: Placed, transaction_status: string, amount = o.total) => bank.set(o.pay, { status_code: '200', transaction_status, gross_amount: amount + '.00', transaction_id: 'tx', payment_type: 'qris' })
const tell = (id: string, amount: number, key = 'SB-test') => notify(new Request('http://x', { method: 'POST', body: JSON.stringify({ order_id: id, status_code: '200', gross_amount: amount + '.00',
  signature_key: createHash('sha512').update(id + '200' + amount + '.00' + key).digest('hex') }) }))
const status = async (o: Placed) => (await sql('select status, payment_status from orders where id = $1', [o.id]))[0]
const old = (o: Placed, minutes = 25) => sql(`update payments set created_at = now() - make_interval(mins => $2) where id = $1`, [o.pay, minutes])
const run = (secret = 'cron-secret') => cron(new Request('http://x', { headers: { authorization: 'Bearer ' + secret } }))

test('paid: the notification only triggers a look at Midtrans, and repeats change nothing', async () => {
  const o = await order(); says(o, 'settlement')
  expect((await tell(o.pay, o.total)).status).toBe(200)
  expect((await tell(o.pay, o.total)).status).toBe(200)
  expect(await status(o)).toEqual({ status: 'received', payment_status: 'paid' })
  expect(await sql("select 1 from order_events where order_id = $1 and status = 'received'", [o.id])).toHaveLength(1)
})
test('no part of a card number is kept', async () => {
  const o = await order()
  bank.set(o.pay, { status_code: '200', transaction_status: 'capture', fraud_status: 'accept', gross_amount: o.total + '.00', transaction_id: 'tx', payment_type: 'credit_card', masked_card: '48111111-1114', bank: 'bca' })
  expect((await tell(o.pay, o.total)).status).toBe(200)
  const [{ last_notification: kept }] = await sql('select last_notification from payments where id = $1', [o.pay])
  expect(kept).toMatchObject({ payment_type: 'credit_card', bank: 'bca' })
  expect(JSON.stringify(kept)).not.toContain('1114')
})
test('a notification that claims paid while Midtrans says pending', async () => {
  const o = await order(); says(o, 'pending')
  expect((await tell(o.pay, o.total)).status).toBe(200)
  expect(await status(o)).toMatchObject({ status: 'awaiting_payment' })
})
test('refused, ignored, or asked to come back later', async () => {
  const o = await order(); says(o, 'settlement')
  expect((await tell(o.pay, o.total, 'wrong')).status).toBe(403)
  expect(await status(o)).toMatchObject({ status: 'awaiting_payment' })
  expect((await tell('payment_notif_test_1', 1000)).status).toBe(200) // the test button in the Midtrans dashboard
  bank.set(o.pay, 'down')
  expect((await tell(o.pay, o.total)).status).toBe(503)
  const stranger = randomUUID()
  expect((await tell(stranger, 1000)).status).toBe(503) // Midtrans does not know it (yet)
  bank.set(stranger, { transaction_status: 'settlement', gross_amount: '1000.00', transaction_id: 't', payment_type: 'qris' })
  expect((await tell(stranger, 1000)).status).toBe(404)
  says(o, 'settlement', 1)
  expect((await tell(o.pay, 1)).status).toBe(200)
  expect(await status(o)).toMatchObject({ status: 'awaiting_payment' }) // wrong amount: logged, never paid
})
test('a refused card is not the end: the customer picks another way to pay in the same window', async () => {
  const o = await order(); says(o, 'deny')
  expect((await tell(o.pay, o.total)).status).toBe(200)
  expect(await loadMyOrder(o.m.id, o.ref)).toMatchObject({ status: 'awaiting_payment', payUrl: 'https://pay/' + o.pay })
  says(o, 'settlement'); await tell(o.pay, o.total)
  expect(await status(o)).toEqual({ status: 'received', payment_status: 'paid' })
  // Nobody tried again: the clean-up ends it.
  const left = await order(); says(left, 'deny'); await tell(left.pay, left.total); await old(left); await run()
  expect(await status(left)).toEqual({ status: 'cancelled', payment_status: 'failed' })
})
test('the clean-up ends old unpaid orders, also when the payment page was never opened', async () => {
  const never = await order(), expired = await order(), late = await order(), young = await order(), down = await order()
  says(expired, 'expire'); says(late, 'settlement'); bank.set(down.pay, 'down')
  for (const o of [never, expired, late, down]) await old(o)
  expect(await (await run()).json()).toMatchObject({ failed: 1 })
  expect(await status(never)).toEqual({ status: 'cancelled', payment_status: 'expired' })
  expect(await status(expired)).toEqual({ status: 'cancelled', payment_status: 'expired' })
  expect(await status(late)).toEqual({ status: 'received', payment_status: 'paid' })
  expect(await status(young)).toMatchObject({ status: 'awaiting_payment' })
  expect(await status(down)).toMatchObject({ status: 'awaiting_payment' })
})
test('the clean-up needs its secret', async () => {
  expect((await run('wrong')).status).toBe(401)
  delete process.env.CRON_SECRET
  expect((await run('undefined')).status).toBe(401)
  process.env.CRON_SECRET = 'cron-secret'
})
test('back from paying: the order page looks at Midtrans itself, before any notification', async () => {
  const o = await order(); says(o, 'pending')
  expect(await loadMyOrder(o.m.id, o.ref)).toMatchObject({ status: 'awaiting_payment', payUrl: 'https://pay/' + o.pay, canCancel: true, outlet: { name: 'E+E GMP' }, items: [{ qty: 1 }], events: [{ status: 'awaiting_payment' }] })
  says(o, 'settlement')
  expect(await loadMyOrder(o.m.id, o.ref)).toMatchObject({ status: 'received', payUrl: null, canCancel: false, refundDue: false, events: [{}, { status: 'received' }] })
  bank.set(o.pay, 'down')
  expect((await loadMyOrders(o.m.id)).map((x) => x.ref)).toEqual([o.ref])
})
test('an order of someone else does not exist', async () => {
  const o = await order(), other = await newMember()
  me = other.who
  expect(await loadMyOrder(other.id, o.ref)).toBeNull()
  expect(await loadMyOrder(o.m.id, o.ref)).toBeNull() // even with the right id: the session decides
  expect(await cancelOrder(o.ref)).toEqual({ ok: false, error: 'not_found' })
  me = anon
  expect(await cancelOrder(o.ref)).toEqual({ ok: false, error: 'login' })
})
test('cancelling: before paying yes, but not when the money has just arrived', async () => {
  const o = await order()
  expect(await cancelOrder(o.ref)).toEqual({ ok: true })
  expect(await status(o)).toMatchObject({ status: 'cancelled' })
  const paid = await order(); says(paid, 'settlement')
  expect(await cancelOrder(paid.ref)).toEqual({ ok: false, error: 'cannot_cancel' })
  expect(await status(paid)).toEqual({ status: 'received', payment_status: 'paid' })
  const counter = await order({ payment: 'counter' })
  expect(await cancelOrder(counter.ref)).toEqual({ ok: true })
  expect(await cancelOrder(counter.ref)).toEqual({ ok: false, error: 'cannot_cancel' })
})
test('an order paid with points only: the member may stop it, the points return and no money is owed', async () => {
  await sql("update outlet_products set ingredient_cost = 13500 where outlet_id = 'gmp' and product_id = 2048")
  const free = async () => {
    const m = await newMember({ points: 50 }); me = m.who
    const r = await placeOrder({ outlet: 'gmp', service: 'take_away', lines: [{ ...latte, free: true }], pickupName: 'Ann', pickupPhone: '081234567890', pickupAt: null, payment: 'gateway',
      idempotencyKey: randomUUID(), seenTotal: 0, seenPoints: 45 })
    if (!r.ok) throw new Error(r.error)
    return { m, ref: r.ref }
  }
  const a = await free()
  expect(await loadMyOrder(a.m.id, a.ref)).toMatchObject({ status: 'received', total: 0, canCancel: true })
  expect(await cancelOrder(a.ref)).toEqual({ ok: true })
  expect(await loadMyOrder(a.m.id, a.ref)).toMatchObject({ status: 'cancelled', refundDue: false, canCancel: false })
  expect(await balance(a.m.id)).toMatchObject({ balance: 50 })
  await one('anonymize_member', { p_member: a.m.id })
  // Once the outlet has accepted it, only the outlet can stop it. Nothing is owed then either.
  const b = await free(), staff = await newStaff('staff', ['gmp']), id = (await loadMyOrder(b.m.id, b.ref))!.id
  await one('set_order_status', { p_actor: staff.id, p_order: id, p_to: 'confirmed' })
  expect(await cancelOrder(b.ref)).toEqual({ ok: false, error: 'cannot_cancel' })
  await one('set_order_status', { p_actor: staff.id, p_order: id, p_to: 'cancelled' })
  expect(await loadMyOrder(b.m.id, b.ref)).toMatchObject({ status: 'cancelled', refundDue: false })
  await sql("update outlet_products set ingredient_cost = null where outlet_id = 'gmp' and product_id = 2048")
})
test('paid after it was cancelled: the customer sees that a refund is due', async () => {
  const o = await order(); await cancelOrder(o.ref); says(o, 'settlement')
  await tell(o.pay, o.total)
  expect(await loadMyOrder(o.m.id, o.ref)).toMatchObject({ status: 'cancelled', refundDue: true, payUrl: null })
})
test('only management records a refund', async () => {
  const o = await order({ payment: 'counter' }), staff = await newStaff('staff', ['gmp']), boss = await newStaff('admin')
  for (const p_to of ['confirmed', 'preparing', 'ready', 'completed']) await one('set_order_status', { p_actor: staff.id, p_order: o.id, p_to })
  await expect(one('set_order_status', { p_actor: staff.id, p_order: o.id, p_to: 'refunded' })).rejects.toThrow('forbidden')
  await one('set_order_status', { p_actor: boss.id, p_order: o.id, p_to: 'refunded' })
  expect(await balance(o.m.id)).toMatchObject({ balance: 0 })
})
