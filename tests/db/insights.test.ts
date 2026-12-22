import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { codeOf, newMember, newStaff, one, rpc, sql, user } from './helpers'

test('insights adds up finished orders per outlet, day, product, promo and tier', async () => {
  const m = await newMember({ points: 400 }), n = await newMember({ points: 0 }), s = await newStaff('admin')
  const line = (product_id: number, name: string, unit_price: number, qty = 1) => ({ product_id, name, qty, unit_price, options: [], note: '', is_free: false, points_cost: 0 })
  const order = async (member: string, outlet: string, day: string, items: ReturnType<typeof line>[], o: Record<string, unknown> = {}, end = 'completed') => {
    const subtotal = items.reduce((t, i) => t + i.qty * i.unit_price, 0), promo = (o.promo_discount as number) ?? 0
    const r = await one('create_order', { p: { member_id: member, outlet_id: outlet, idempotency_key: randomUUID(), service: 'dine_in', pickup_name: 'A', pickup_phone: '1', pickup_at: null,
      payment_method: 'counter', subtotal, member_discount: 0, promo_id: null, promo_name: null, promo_discount: 0, fee: 0, total: subtotal - promo, points_used: 0, ...o, items } })
    for (const to of end === 'completed' ? ['confirmed', 'preparing', 'ready', 'completed'] : end ? [end] : []) await rpc('set_order_status', { p_actor: s.id, p_order: r.id, p_to: to })
    await sql('update public.orders set created_at = $2 where id = $1', [r.id, day])
    await sql('update public.points_ledger set created_at = $2 where order_id = $1', [r.id, day])
    return r.id as string
  }
  // 20:00 UTC on 4 May is 03:00 on 5 May in Jakarta
  await order(m.id, 'gmp', '2025-05-04T20:00:00Z', [line(2003, 'Latte', 42000), line(2048, 'French Fries', 45000)])
  await order(m.id, 'gmp', '2025-05-07T05:00:00Z', [line(2003, 'Latte', 42000, 2), line(2048, 'French Fries', 45000)], { promo_id: 1, promo_name: '20% off', promo_discount: 25800 })
  await order(n.id, 'tri', '2025-05-07T06:00:00Z', [line(2017, 'Matcha Latte', 45000)])
  await order(n.id, 'gmp', '2025-05-07T07:00:00Z', [line(2003, 'Latte', 42000)], {}, 'cancelled')
  await order(n.id, 'gmp', '2025-05-07T08:00:00Z', [line(2003, 'Latte', 42000)], {}, '')
  const refused = await order(n.id, 'gmp', '2025-05-07T09:00:00Z', [line(2003, 'Latte', 42000)], {}, 'cancelled')

  const rate = async () => (await get('gmp')).online.cancelRate
  const get = async (outlet: string | null) => (await one('insights', { p_outlet: outlet, p_from: '2025-05-01T00:00:00+07:00', p_to: '2025-06-01T00:00:00+07:00' })).insights
  const all = await get(null)
  expect(all.online).toMatchObject({ sales: 87000 + 103200 + 45000, orders: 3, avg: 78400, open: 1 })
  expect(all.online.cancelRate).toBeCloseTo(2 / 5)
  // Paying a cancelled order back does not make it less cancelled.
  expect(await rate()).toBeCloseTo(2 / 4)
  await sql("update public.orders set status = 'refunded', payment_status = 'refunded' where id = $1", [refused])
  expect(await rate()).toBeCloseTo(2 / 4)
  expect(all.daily).toHaveLength(31) // every day of the range, so a quiet day is a zero in the chart
  expect(all.daily.slice(4, 7)).toEqual([
    { day: '2025-05-05', orders: 1, revenue: 87000 }, { day: '2025-05-06', orders: 0, revenue: 0 }, { day: '2025-05-07', orders: 2, revenue: 148200 }])
  expect(all.outlets).toEqual([{ outlet: 'gmp', revenue: 190200, transactions: 2 }, { outlet: 'tri', revenue: 45000, transactions: 1 }])
  expect(all.products[0]).toMatchObject({ id: 2003, name: 'Latte', units: 3, revenue: 126000 })
  expect(all.products[0].share).toBeCloseTo(126000 / 261000)
  expect(all.products[0].frequency).toBeCloseTo(2 / 3)
  expect(all.categories.find((c: { name: string }) => c.name === 'Snack')).toEqual({ name: 'Snack', revenue: 90000 })
  expect(all.pairs).toEqual([{ a: 'Latte', b: 'French Fries', count: 2 }])
  expect(all.favouritesByTier).toEqual([{ tier: 'Bronze', products: ['Matcha Latte'] }, { tier: 'Silver', products: ['Latte', 'French Fries'] }])
  expect(all.members.repeatRate).toBeCloseTo(1 / 2)
  expect(all.members.tiers.map((t: { tier: string }) => t.tier)).toEqual(['Bronze', 'Silver', 'Gold', 'Platinum'])
  expect(all.points).toEqual({ issued: 8 + 10 + 4, redeemed: 0 })
  expect(all.promos).toEqual([{ id: 1, name: '20% off', orders: 1, discount: 25800 }])
  expect((await get('tri')).online).toMatchObject({ sales: 45000, orders: 1 })
  expect((await get('moi')).online).toEqual({ sales: 0, orders: 0, avg: 0, cancelRate: 0, open: 0 })
  expect(await codeOf(rpc('insights', { p_outlet: null, p_from: null, p_to: null }, user(s.id)))).toMatch(/permission denied/)
})
