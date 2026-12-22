import { describe, expect, test } from 'vitest'
import { priceBag, type BagLine, type CatalogueItem } from '@/lib/pricing'
import { runningPromos, type Promo, type PromoRow } from '@/lib/promos'

const item = (id: number, price: number, o: Partial<CatalogueItem> = {}): [number, CatalogueItem] =>
  [id, { id, name: 'P' + id, price, available: true, archived: false, orderable: true, ingredientCost: 13500, memberDiscount: 0, ...o }]
const items = new Map([item(1, 40000), item(2, 50000), item(3, 60000), item(4, 30000)])
const oat = [{ group: 'Milk', choice: 'Oat Milk', price: 9000 }]
const line = (productId: number, qty = 1, o: Partial<BagLine> = {}): BagLine => {
  const options = o.options ?? [], extra = options.reduce((s, x) => s + x.price, 0)
  return { key: productId + (o.free ? 'f' : '') + extra, productId, qty, options, note: '', free: false, seenUnitPrice: o.free ? extra : items.get(productId)!.price + extra, ...o }
}
const promo = (id: number, o: Partial<Promo>): Promo => ({ id, name: 'Offer ' + id, type: 'percent', value: null, buy: null, get: null, productIds: [], ...o })
const price = (lines: BagLine[], promos: Promo[], map = items, fee = 0) => priceBag(lines, map, { fee, divisor: 300, isMember: true, promos })
const off = (lines: BagLine[], ...promos: Promo[]) => price(lines, promos).promoDiscount

describe('one offer', () => {
  test('percent counts the options too, only on the products of the offer', () => {
    expect(off([line(1, 2, { options: oat }), line(2)], promo(1, { value: 20 }))).toBe(29600)
    expect(off([line(1, 2, { options: oat }), line(2)], promo(1, { value: 20, productIds: [1] }))).toBe(19600)
  })
  test('percent is rounded to a whole Rupiah', () => {
    const odd = new Map([item(1, 33333)])
    expect(price([{ ...line(1), seenUnitPrice: 33333 }], [promo(1, { value: 15 })], odd).promoDiscount).toBe(5000)
  })
  test('buy 2 get 1: the cheapest is free, the oat milk on it is not', () => {
    const b2g1 = promo(2, { type: 'buy_x_get_y', buy: 2, get: 1 })
    expect(off([line(1, 1, { options: oat }), line(2), line(3)], b2g1)).toBe(40000)
    expect(off([line(1), line(2)], b2g1)).toBe(0)
    expect(off([line(1, 6)], b2g1)).toBe(80000)
    expect(off([line(1, 5)], b2g1)).toBe(40000)
    expect(off([line(1), line(2), line(3)], { ...b2g1, productIds: [1, 2] })).toBe(0)
  })
  test('second cup: half off the cheaper cup of each pair', () => {
    const second = promo(3, { type: 'second_cup', value: 50 })
    expect(off([line(1), line(2)], second)).toBe(20000)
    expect(off([line(1), line(2), line(3), line(4)], second)).toBe(35000)
    expect(off([line(1)], second)).toBe(0)
  })
  test('items bought with points take no part', () => {
    expect(off([line(1, 1, { free: true, options: oat }), line(2), line(3)], promo(2, { type: 'buy_x_get_y', buy: 2, get: 1 }))).toBe(0)
    expect(off([line(1, 1, { free: true, options: oat }), line(2)], promo(1, { value: 10 }))).toBe(5000)
  })
})

describe('never combined: the largest saving wins', () => {
  const twenty = promo(1, { value: 20, name: 'Christmas' }), b2g1 = promo(2, { type: 'buy_x_get_y', buy: 2, get: 1, name: 'Buy 2 Get 1' })
  test('between promos', () => {
    expect(price([line(1), line(2), line(3)], [twenty, b2g1])).toMatchObject({ promo: { id: 2, name: 'Buy 2 Get 1' }, promoDiscount: 40000, subtotal: 150000, total: 110000 })
    expect(price([line(1), line(2)], [twenty, b2g1])).toMatchObject({ promo: { id: 1 }, promoDiscount: 18000, total: 72000 })
  })
  const member = new Map([item(1, 40000, { memberDiscount: 5000 }), item(2, 50000)])
  const m = [{ ...line(1), seenUnitPrice: 35000 }]
  test('member prices win over a smaller promo', () => {
    expect(price(m, [promo(1, { value: 10 })], member)).toMatchObject({ promo: null, promoDiscount: 0, memberDiscount: 5000, total: 35000, notices: [], lines: [{ unitPrice: 35000 }] })
  })
  test('a larger promo replaces them: lines go back to the list price and add up', () => {
    const r = price(m, [twenty], member, 2000)
    expect(r).toMatchObject({ promo: { id: 1 }, promoDiscount: 8000, memberDiscount: 0, subtotal: 40000, fee: 2000, total: 34000, notices: [], lines: [{ unitPrice: 40000 }] })
  })
  test('an equal saving keeps the member price, and the older promo', () => {
    expect(price(m, [promo(1, { value: 12.5 })], member)).toMatchObject({ promo: null, memberDiscount: 5000 })
    expect(price([line(1)], [promo(9, { value: 20 }), promo(4, { value: 20 })])).toMatchObject({ promo: { id: 4 } })
  })
  test('nothing running', () => {
    expect(price([line(1)], [])).toMatchObject({ promo: null, promoDiscount: 0, total: 40000 })
    expect(price([], [twenty])).toMatchObject({ promo: null, total: 0 })
  })
})

describe('runningPromos', () => {
  const row = (o: Partial<PromoRow>): PromoRow => ({ id: 1, name: 'Diskon', title: 'Christmas', type: 'percent', value: 20, buy_qty: null, get_qty: null, product_ids: [], outlet_id: null,
    starts_on: '2026-12-23', ends_on: '2027-01-10', active: true, banner_path: null, show_in_app: true, show_on_web: true, ...o })
  const on = (at: string, o: Partial<PromoRow> = {}) => runningPromos([row(o)], 'gmp', new Date(at)).promos.length
  test('first and last day count in full, in Jakarta time', () => {
    expect(on('2026-12-22T16:59:59Z')).toBe(0)
    expect(on('2026-12-22T17:00:00Z')).toBe(1)
    expect(on('2027-01-10T16:59:59Z')).toBe(1)
    expect(on('2027-01-10T17:00:00Z')).toBe(0)
  })
  test('paused, or for another outlet', () => {
    expect(on('2026-12-25T03:00:00Z', { active: false })).toBe(0)
    expect(on('2026-12-25T03:00:00Z', { outlet_id: 'tri' })).toBe(0)
    expect(on('2026-12-25T03:00:00Z', { outlet_id: 'gmp' })).toBe(1)
  })
  test('the customer sees the title, or the staff name without one', () => {
    const name = (o: Partial<PromoRow>) => runningPromos([row(o)], 'gmp', new Date('2026-12-25T03:00:00Z')).promos[0].name
    expect(name({})).toBe('Christmas')
    expect(name({ title: null })).toBe('Diskon')
  })
  test('member prices become a price per product: the largest one', () => {
    const r = runningPromos([row({ id: 5, type: 'member_price', value: 5000, product_ids: [1, 2] }), row({ id: 6, type: 'member_price', value: 7000, product_ids: [2] })], 'gmp', new Date('2026-12-25T03:00:00Z'))
    expect(r.promos).toEqual([])
    expect([...r.memberDiscount]).toEqual([[1, 5000], [2, 7000]])
  })
})
