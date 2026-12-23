import { describe, expect, test } from 'vitest'
import { parseImport } from '@/lib/import'
import { HoursSchema, NewStaffSchema, ProductSchema, PromoSchema, SettingsSchema } from '@/lib/schemas'

describe('parseImport', () => {
  test('the first of two lines with the same name counts; a line with too many parts is refused', () => {
    expect(parseImport('Tea; Earl Grey; 35\nTea; earl grey; 39\nTea; Oolong; 35; hot')).toEqual({
      rows: [{ category: 'Tea', name: 'Earl Grey', price: 35000 }], errors: [{ line: 2, why: 'twice' }, { line: 3, why: 'parts' }] })
  })
  test('one item per line, three separators, short prices in thousands', () => {
    expect(parseImport('Coffee; Latte; 42\nTea|Earl Grey|39000\nMatcha Series\tUbe Matcha\t48\nbad line')).toEqual({
      rows: [{ category: 'Coffee', name: 'Latte', price: 42000 }, { category: 'Tea', name: 'Earl Grey', price: 39000 }, { category: 'Matcha Series', name: 'Ube Matcha', price: 48000 }],
      errors: [{ line: 4, why: 'name' }] })
  })
  test('empty lines, Rp and dots are fine; half prices, empty names and too long names are not', () => {
    expect(parseImport('\r\n Coffee ; Latte ; Rp 42.000 \r\n\r\nCoffee;;42\nCoffee;Latte;42,5\nCoffee;Latte;-5\nCoffee;' + 'x'.repeat(81) + ';42\nFree;Water;0')).toEqual({
      rows: [{ category: 'Coffee', name: 'Latte', price: 42000 }, { category: 'Free', name: 'Water', price: 0 }], errors: [{ line: 4, why: 'name' }, { line: 5, why: 'price' }, { line: 6, why: 'price' }, { line: 7, why: 'long' }] })
  })
})

const settings = { earn_rate: 10000, points_divisor: 300, points_expiry_months: 6, welcome_points: 50, birthday_points: 50, service_fee: 0, stamp_goal: 10, stamp_max_per_receipt: 10,
  receipt_max_amount: 50000000, tiers: [['Bronze', 0], ['Silver', 300]] }
const ok = (s: { safeParse(x: unknown): { success: boolean } }, x: unknown) => s.safeParse(x).success

test('SettingsSchema: tiers start at zero and rise, no rate of zero', () => {
  expect(ok(SettingsSchema, settings)).toBe(true)
  for (const bad of [{ tiers: [['Bronze', 0], ['Silver', 800], ['Gold', 300]] }, { tiers: [['Bronze', 10]] }, { tiers: [] }, { tiers: [['', 0]] }, { tiers: [['A', 0], ['A', 5]] },
    { earn_rate: 0 }, { points_divisor: 0 }, { stamp_goal: 0 }, { service_fee: -1 }, { earn_rate: 1.5 }]) expect(ok(SettingsSchema, { ...settings, ...bad }), JSON.stringify(bad)).toBe(false)
})
test('HoursSchema', () => {
  const h = { openTime: '08:00', closeTime: '22:00', slotMinutes: 15, leadMinutes: 20 }
  expect(ok(HoursSchema, h)).toBe(true)
  expect(ok(HoursSchema, { ...h, openTime: null, closeTime: null })).toBe(true)
  for (const bad of [{ openTime: '25:00' }, { openTime: null }, { closeTime: '08:00' }, { slotMinutes: 4 }, { leadMinutes: -1 }]) expect(ok(HoursSchema, { ...h, ...bad }), JSON.stringify(bad)).toBe(false)
})
test('NewStaffSchema: outlet staff need an outlet, management does not', () => {
  const s = { name: 'Ayu', email: 'a@b.co', password: 'x'.repeat(12), role: 'staff', outlets: ['gmp'] }
  expect(ok(NewStaffSchema, s)).toBe(true)
  expect(ok(NewStaffSchema, { ...s, role: 'admin', outlets: [] })).toBe(true)
  for (const bad of [{ outlets: [] }, { password: 'x'.repeat(11) }, { email: 'a' }, { role: 'owner' }, { outlets: ['nope'] }, { name: ' ' }]) expect(ok(NewStaffSchema, { ...s, ...bad }), JSON.stringify(bad)).toBe(false)
})
test('PromoSchema: each kind needs its own numbers', () => {
  const p = { name: 'Diskon', title: null, type: 'percent', value: 20, buy: null, get: null, productIds: [], outlet: null, from: '2026-12-23', to: '2027-01-10', active: true, app: true, web: true, banner: null }
  expect(ok(PromoSchema, p)).toBe(true)
  expect(ok(PromoSchema, { ...p, type: 'buy_x_get_y', value: null, buy: 2, get: 1 })).toBe(true)
  expect(ok(PromoSchema, { ...p, type: 'member_price', value: 5000, productIds: [1] })).toBe(true)
  for (const bad of [{ value: 0 }, { value: 101 }, { value: null }, { to: '2026-12-22' }, { from: '2026-02-30' }, { type: 'buy_x_get_y', buy: 2, get: null }, { type: 'member_price', value: 5000 },
    { name: '' }, { outlet: 'nope' }, { banner: 'https://evil.example/x.png' }]) expect(ok(PromoSchema, { ...p, ...bad }), JSON.stringify(bad)).toBe(false)
  expect(PromoSchema.parse({ ...p, type: 'second_cup', value: 50, buy: 3, get: 3 })).toMatchObject({ buy: null, get: null }) // leftovers of another kind
})
test('ProductSchema: a new item needs a price; options are checked', () => {
  const p = { name: 'Latte', categoryId: 1, kind: 'drink', price: 42000, description: '', sku: '', prepMinutes: null, drinkProfile: { temps: 'both', sugar: true, ice: true, milk: true }, options: [], pairId: null, photoChecked: false }
  expect(ok(ProductSchema, p)).toBe(true)
  expect(ok(ProductSchema, { ...p, price: undefined })).toBe(false)
  expect(ok(ProductSchema, { ...p, price: undefined, id: 5 })).toBe(true)
  for (const bad of [{ kind: 'x' }, { price: -1 }, { options: [{ name: 'Milk' }] }, { drinkProfile: { temps: 'warm' } }, { name: ' ' }]) expect(ok(ProductSchema, { ...p, ...bad }), JSON.stringify(bad)).toBe(false)
})
