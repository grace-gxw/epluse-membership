import { expect, test } from 'vitest'
import type { Member } from '@/lib/auth'
import type { OutletCatalogue } from '@/lib/catalogue'
import { drinkGroups } from '@/lib/options'
import { prepareOrder } from '@/lib/order'
import type { BagLine } from '@/lib/pricing'

const tenAM = new Date('2026-12-16T03:00:00Z') // 10:00 Jakarta
const member: Member = { userId: 'u1', code: 'EE-AAAA-BBBB', name: 'Ann', email: null, phone: '+6281234567890', birthday: null }
const item = (id: number, name: string, price: number, o: Record<string, unknown> = {}) =>
  [id, { id, name, price, available: true, archived: false, orderable: true, ingredientCost: null, memberDiscount: 0, ...o }] as const
const cat: OutletCatalogue = {
  outlet: { id: 'gmp', name: 'GMP', openTime: '08:00', closeTime: '22:00', slotMinutes: 15, leadMinutes: 20 },
  items: new Map([item(2003, 'Latte', 42000, { memberDiscount: 5000, ingredientCost: 13500 }), item(2002, 'Americano', 42000), item(54, 'Tiramisu', 50000, { orderable: false })]),
  groups: new Map([[2003, drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 9000)], [2002, []], [54, []]]),
  settings: { earnRate: 10000, pointsDivisor: 300, serviceFee: 0, tiers: [], stampGoal: 10 }, promos: [],
}
const base = [{ group: 'Temperature', choice: 'Iced', price: 0 }, { group: 'Sweetness', choice: 'Regular Sugar', price: 0 }, { group: 'Ice', choice: 'Regular Ice', price: 0 }]
const oat = { group: 'Milk', choice: 'Oat Milk', price: 9000 }
const regular = { group: 'Milk', choice: 'Regular Milk', price: 0 }
const line = (o: Partial<BagLine>): BagLine => ({ key: 'k', productId: 2003, qty: 2, options: [...base, oat], note: '', free: false, seenUnitPrice: 46000, ...o })
const input = { outlet: 'gmp' as const, service: 'dine_in' as const, lines: [line({})], pickupName: 'Ann', pickupPhone: '0812-3456 7890', pickupAt: null,
  seenTotal: 92000, seenPoints: 0, payment: 'gateway' as const, idempotencyKey: '3f1b2c4e-5a6d-4e8f-9a0b-1c2d3e4f5a6b' }

test('closed at 05:50 Jakarta even though the server is on UTC', () => {
  expect(prepareOrder(input, cat, member, 0, new Date('2026-12-15T22:50:00Z'))).toEqual({ ok: false, error: 'closed' })
})
test('pickup slots', () => {
  expect(prepareOrder({ ...input, pickupAt: '2026-12-16T10:20:00+07:00' }, cat, member, 0, tenAM)).toMatchObject({ ok: false, error: 'bad_slot' })
  expect(prepareOrder({ ...input, pickupAt: '2026-12-16T10:30:00+07:00' }, cat, member, 0, tenAM)).toMatchObject({ ok: true })
})
test('bad phone', () => {
  expect(prepareOrder({ ...input, pickupPhone: '12ab' }, cat, member, 0, tenAM)).toMatchObject({ ok: false, error: 'bad_phone' })
})
test('bad options', () => {
  expect(prepareOrder({ ...input, lines: [line({ options: base })] }, cat, member, 0, tenAM)).toMatchObject({ ok: false, error: 'bad_options' })
  expect(prepareOrder({ ...input, lines: [line({ options: [...base, { ...oat, price: 0 }] })] }, cat, member, 0, tenAM)).toMatchObject({ error: 'bad_options' })
})
test('stale price -> changed with notices', () => {
  const l = line({ productId: 2002, options: [], seenUnitPrice: 40000 })
  expect(prepareOrder({ ...input, lines: [l] }, cat, member, 0, tenAM)).toMatchObject({ ok: false, error: 'changed', notices: [{ kind: 'price_changed', from: 40000, to: 42000 }] })
})
test('missing, sold-out and display products come back as notices', () => {
  expect(prepareOrder({ ...input, lines: [line({ productId: 999 })] }, cat, member, 0, tenAM)).toMatchObject({ error: 'changed', notices: [{ kind: 'removed' }] })
  expect(prepareOrder({ ...input, lines: [line({ productId: 54, options: [], seenUnitPrice: 50000 })] }, cat, member, 0, tenAM))
    .toMatchObject({ error: 'changed', notices: [{ kind: 'removed', name: 'Tiramisu' }] })
})
test('free drink needs enough points (45)', () => {
  const free = line({ free: true, qty: 1, options: [...base, regular], seenUnitPrice: 0 })
  expect(prepareOrder({ ...input, lines: [free], seenTotal: 0, seenPoints: 45 }, cat, member, 40, tenAM)).toMatchObject({ error: 'insufficient_points' })
  expect(prepareOrder({ ...input, lines: [free], seenTotal: 0, seenPoints: 45 }, cat, member, 45, tenAM)).toMatchObject({ ok: true, payload: { points_used: 45, total: 0 } })
})
test('ok payload', () => {
  expect(prepareOrder(input, cat, member, 0, tenAM)).toMatchObject({ ok: true, payload: {
    subtotal: 102000, member_discount: 10000, total: 92000, points_used: 0, pickup_phone: '+6281234567890', member_id: 'u1', outlet_id: 'gmp',
    pickup_at: null, service: 'dine_in', promo_id: null, promo_name: null, promo_discount: 0,
    items: [{ product_id: 2003, unit_price: 46000, qty: 2 }] } })
})
test('a promo that saves more than the member price: list prices, one discount, and it adds up', () => {
  const r = prepareOrder({ ...input, seenTotal: 81600 }, { ...cat, promos: [{ id: 7, name: 'Christmas', type: 'percent', value: 20, buy: null, get: null, productIds: [] }] }, member, 0, tenAM)
  expect(r).toMatchObject({ ok: true, payload: { subtotal: 102000, member_discount: 0, promo_id: 7, promo_name: 'Christmas', promo_discount: 20400, total: 81600, items: [{ unit_price: 51000 }] } })
})
