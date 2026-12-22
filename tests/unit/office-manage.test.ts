import { describe, expect, test } from 'vitest'
import { chartScale, perMonth, promoClash, promoRule, promoState, shortRp } from '@/lib/office-text'
import { checkOptionsText, optionsText, parseOptionsText } from '@/lib/options'
import type { PromoRow } from '@/lib/promos'

const promo = (p: Partial<PromoRow>): PromoRow => ({ id: 1, name: 'A', title: null, type: 'percent', value: 20, buy_qty: null, get_qty: null, product_ids: [], outlet_id: null, starts_on: '2026-12-01', ends_on: '2026-12-31', active: true, banner_path: null, show_in_app: true, show_on_web: false, ...p })
const names = new Map([[1, 'Latte'], [2, 'Mocha'], [3, 'Espresso'], [4, 'Americano'], [5, 'Donut']])

describe('promo', () => {
  test('says what it does', () => {
    expect(promoRule(promo({}), names)).toBe('Diskon 20% untuk semua menu.')
    expect(promoRule(promo({ type: 'buy_x_get_y', value: null, buy_qty: 2, get_qty: 1, product_ids: [1, 2] }), names)).toBe('Beli 2 gratis 1 untuk Latte dan Mocha. Yang gratis adalah yang termurah.')
    expect(promoRule(promo({ type: 'second_cup', value: 50, product_ids: [1] }), names)).toBe('Cup kedua diskon 50% untuk Latte. Berlaku pada yang termurah.')
    expect(promoRule(promo({ type: 'member_price', value: 5000, product_ids: [1, 2, 3, 4, 5] }), names)).toBe('Potongan Rp5.000 per item untuk member: Latte, Mocha, Espresso, dan 2 item lain.')
  })
  test('knows if it runs today, first and last day included', () => {
    const on = (day: string, p = {}) => promoState(promo(p), day).text
    expect([on('2026-11-30'), on('2026-12-01'), on('2026-12-31'), on('2027-01-01'), on('2026-12-10', { active: false })]).toEqual(['Terjadwal', 'Berjalan', 'Berjalan', 'Selesai', 'Dijeda'])
  })
  test('finds the promos that can meet on one order', () => {
    const all = [promo({ id: 1, name: 'Natal', product_ids: [1] }), promo({ id: 2, name: 'Mati', active: false }), promo({ id: 3, name: 'GMP', outlet_id: 'gmp' }), promo({ id: 4, name: 'Januari', starts_on: '2027-01-01', ends_on: '2027-01-31' })]
    const clash = (p: Partial<PromoRow>) => promoClash(promo({ id: 9, ...p }), all).map((x) => x.name)
    expect(clash({})).toEqual(['Natal', 'GMP'])
    expect(clash({ outlet_id: 'tri' })).toEqual(['Natal'])
    expect(clash({ product_ids: [2] })).toEqual(['GMP'])
    expect(clash({ id: 1 })).toEqual(['GMP'])
    expect(clash({ ends_on: '2027-01-05' })).toEqual(['Natal', 'GMP', 'Januari'])
  })
})

describe('report', () => {
  test('short money', () => {
    expect([0, 950_000, 1_000_000, 1_250_000, 45_600_000, 123_400_000, 2_500_000_000].map(shortRp)).toEqual(['Rp0', 'Rp950.000', 'Rp1 jt', 'Rp1,3 jt', 'Rp45,6 jt', 'Rp123 jt', 'Rp2,5 M'])
  })
  test('the scale is round and holds the highest bar', () => {
    expect(chartScale(0)).toEqual({ step: 50_000, top: 50_000 })
    expect(chartScale(420_000)).toEqual({ step: 100_000, top: 500_000 })
    expect(chartScale(3_100_000)).toEqual({ step: 1_000_000, top: 4_000_000 })
    expect(chartScale(9_000_000)).toEqual({ step: 2_000_000, top: 10_000_000 })
  })
  test('days added up per month', () => {
    expect(perMonth([{ day: '2026-11-29', orders: 1, revenue: 10 }, { day: '2026-11-30', orders: 2, revenue: 20 }, { day: '2026-12-01', orders: 3, revenue: 30 }]))
      .toEqual([{ day: '2026-11-01', orders: 3, revenue: 30 }, { day: '2026-12-01', orders: 3, revenue: 30 }])
  })
})

describe('own options of an item, as text', () => {
  test('prices as people write them', () => {
    expect(parseOptionsText('Saus: Sambal, Keju +5.000, Truffle + Rp 12.500')[0].choices).toEqual([{ name: 'Sambal', price: 0 }, { name: 'Keju', price: 5000 }, { name: 'Truffle', price: 12500 }])
  })
  test('there and back, with the usual choice kept', () => {
    const groups = [{ name: 'Saus', required: true, default: 'Keju', choices: [{ name: 'Sambal', price: 0 }, { name: 'Keju', price: 5000 }] }]
    expect(optionsText(groups)).toBe('Saus*: Sambal, Keju +5000')
    expect(checkOptionsText(optionsText(groups), groups)).toEqual({ groups })
    expect(checkOptionsText('Saus*: Sambal', groups)).toEqual({ groups: [{ name: 'Saus', required: true, choices: [{ name: 'Sambal', price: 0 }] }] })
    expect(checkOptionsText('  \n', groups)).toEqual({ groups: [] })
  })
  test('what the shop could not use is refused with its line', () => {
    expect(checkOptionsText('Saus: Sambal\nKeju', [])).toEqual({ line: 2 })
    expect(checkOptionsText('Saus*:', [])).toEqual({ line: 1 })
    expect(checkOptionsText('Saus: A\nsaus: B', [])).toEqual({ line: 2 })
    expect(checkOptionsText('Saus: A, a', [])).toEqual({ line: 1 })
    expect(checkOptionsText('Milk: A', [])).toEqual({ line: 1 })
    expect(checkOptionsText(`Saus: ${'x'.repeat(61)}`, [])).toEqual({ line: 1 })
    expect(checkOptionsText('Saus: Keju + mahal', [])).toEqual({ line: 1 })
  })
})
