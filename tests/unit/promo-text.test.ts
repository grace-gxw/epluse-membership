import { expect, test } from 'vitest'
import { howText, periodText, startsText } from '@/lib/promo-text'
import type { PromoRow } from '@/lib/promos'

const how = (o: Partial<PromoRow>) => howText({ type: 'percent', value: null, buy_qty: null, get_qty: null, product_ids: [], ...o })

test('every kind of promo says what the customer has to do', () => {
  expect(how({ value: 20 })).toBe('20% off your whole order, taken off at checkout.')
  expect(how({ value: 20, product_ids: [1] })).toBe('20% off these items, taken off at checkout.')
  expect(how({ type: 'buy_x_get_y', buy_qty: 2, get_qty: 1 })).toBe('Put 3 in your bag. The lowest priced one is free.')
  expect(how({ type: 'buy_x_get_y', buy_qty: 3, get_qty: 2 })).toBe('Put 5 in your bag. The 2 lowest priced ones are free.')
  expect(how({ type: 'second_cup', value: 50 })).toBe('Put two in your bag. The lower priced one is half price.')
  expect(how({ type: 'second_cup', value: 30 })).toBe('Put two in your bag. The lower priced one is 30% off.')
  expect(how({ type: 'member_price', value: 5000, product_ids: [1] })).toBe('Members pay Rp5.000 less for each of these.')
})
test('the dates', () => {
  expect(periodText('2026-12-23', '2027-01-10')).toBe('23 December 2026 to 10 January 2027')
  expect(periodText('2026-12-23', '2026-12-31')).toBe('23 December to 31 December 2026')
  expect(startsText('2027-01-01', '2026-12-23')).toBe('Starts 1 January')
  expect(startsText('2026-12-23', '2026-12-23')).toBeNull()
})
