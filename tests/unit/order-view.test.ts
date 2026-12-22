import { describe, expect, test } from 'vitest'
import type { MenuItem } from '@/lib/menu'
import { isActive, itemsText, pickupNo, pickupText, reorderLines, statusNote, trail } from '@/lib/order-view'
import type { OrderItem } from '@/lib/orders'

test('the counter calls the last part of the number', () => {
  expect(pickupNo('EE-GMP-1222-014')).toBe('014')
  expect(pickupNo('EE-GMP-1222-1014')).toBe('1014')
})
test('an order is active until it is collected or stopped', () => {
  expect((['awaiting_payment', 'received', 'confirmed', 'preparing', 'ready'] as const).every(isActive)).toBe(true)
  expect((['completed', 'cancelled', 'refunded'] as const).some(isActive)).toBe(false)
})
test('pickup time is Jakarta time', () => {
  expect(pickupText({ pickupAt: null, service: 'take_away' })).toBe('Take away · as soon as it is ready')
  expect(pickupText({ pickupAt: '2026-12-23T07:15:00+00:00', service: 'dine_in' })).toBe('Dine in · 14:15')
})
test('items are counted by piece', () => {
  expect(itemsText([{ qty: 2 }, { qty: 1 }])).toBe('3 items')
  expect(itemsText([{ qty: 1 }])).toBe('1 item')
})

describe('what the customer reads', () => {
  const o = { status: 'cancelled', refundDue: false, pointsUsed: 0, payUrl: null } as const
  test('a stopped order says what happens to money and points', () => {
    expect(statusNote(o)).toBe('This order was cancelled.')
    expect(statusNote({ ...o, pointsUsed: 14 })).toBe('This order was cancelled. The points you used are back on your pass.')
    expect(statusNote({ ...o, refundDue: true })).toBe('This order was cancelled. You already paid, so the outlet will contact you about your money.')
  })
  test('waiting for payment depends on whether there is still a payment page', () => {
    expect(statusNote({ ...o, status: 'awaiting_payment', payUrl: 'https://pay.test' })).toBe('Finish the payment and the outlet gets your order.')
    expect(statusNote({ ...o, status: 'awaiting_payment' })).toBe('We are waiting for the payment. This page updates by itself.')
  })
})

describe('trail', () => {
  const at = (n: number) => `2026-12-23T07:0${n}:00Z`
  test('steps that happened carry their time, the current one is marked', () => {
    const t = trail('confirmed', [{ status: 'received', at: at(0) }, { status: 'confirmed', at: at(3) }])
    expect(t.map((s) => [s.label, s.at, s.now])).toEqual([['Received', at(0), false], ['Confirmed', at(3), true], ['Being made', null, false], ['Ready', null, false], ['Collected', null, false]])
  })
  test('a stopped order shows only what happened', () => {
    expect(trail('cancelled', [{ status: 'received', at: at(0) }, { status: 'cancelled', at: at(1) }]).map((s) => s.label)).toEqual(['Received', 'Cancelled'])
  })
  test('while the payment is open that is the first step', () => {
    expect(trail('awaiting_payment', [{ status: 'awaiting_payment', at: at(0) }]).map((s) => [s.label, s.now])[0]).toEqual(['Waiting for payment', true])
  })
})

describe('order again', () => {
  const milk = { name: 'Milk', required: true, default: 'Fresh', choices: [{ name: 'Fresh', price: 0 }, { name: 'Oat', price: 9000 }] }
  const item = (o: Partial<MenuItem> = {}): MenuItem => ({ id: 1, name: 'Latte', category: 'Coffee', desc: null, img: null, kind: 'drink', price: 42000, memberDiscount: 0, available: true, groups: [milk], panel: true, pts: 12, tag: null, pair: null, ...o })
  const line = (o: Partial<OrderItem> = {}): OrderItem => ({ productId: 1, name: 'Latte', qty: 2, unitPrice: 40000, options: [{ group: 'Milk', choice: 'Oat', price: 5000 }], note: 'warm', free: false, pointsCost: 0, ...o })
  test('the same choices at today’s price', () => {
    expect(reorderLines([line()], [item()])).toEqual({ missing: [], lines: [{ productId: 1, qty: 2, note: 'warm', free: false, options: [{ group: 'Milk', choice: 'Oat', price: 9000 }], seenUnitPrice: 51000 }] })
  })
  test('what is gone, sold out or offered differently is named; redeemed items are left out', () => {
    expect(reorderLines([line({ productId: 9, name: 'Old drink' })], [item()])).toEqual({ lines: [], missing: ['Old drink'] })
    expect(reorderLines([line()], [item({ available: false })])).toEqual({ lines: [], missing: ['Latte'] })
    expect(reorderLines([line({ options: [{ group: 'Milk', choice: 'Soy', price: 0 }] })], [item()])).toEqual({ lines: [], missing: ['Latte'] })
    expect(reorderLines([line({ free: true })], [item()])).toEqual({ lines: [], missing: [] })
  })
})
