import { describe, expect, test } from 'vitest'
import type { MenuItem } from '@/lib/menu'
import { isActive, itemsText, liveText, minutesLeft, orderNames, pickupNo, pickupText, reorderLines, stageOf, statusNote, usualIds } from '@/lib/order-view'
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
  const o = { status: 'cancelled', refundDue: false, pointsUsed: 0, pointsEarned: 0, pickupAt: null, payUrl: null } as const
  test('a stopped order says what happens to money and points', () => {
    expect(statusNote(o)).toBe('This order was cancelled.')
    expect(statusNote({ ...o, pointsUsed: 14 })).toBe('This order was cancelled. The points you used are back in your balance.')
    expect(statusNote({ ...o, refundDue: true })).toBe('This order was cancelled. Refund in progress. The outlet will contact you.')
  })
  test('waiting for payment depends on whether there is still a payment page', () => {
    expect(statusNote({ ...o, status: 'awaiting_payment', payUrl: 'https://pay.test' })).toBe('Finish the payment and the outlet gets your order.')
    expect(statusNote({ ...o, status: 'awaiting_payment' })).toBe('We are waiting for the payment. This page updates by itself.')
  })
  test('how long it takes, only while that is known', () => {
    expect(statusNote({ ...o, status: 'confirmed' }, 12)).toBe('We have your order. About 12 minutes.')
    expect(statusNote({ ...o, status: 'received' })).toBe('We have your order.')
    expect(statusNote({ ...o, status: 'preparing' }, 5)).toBe('Being made now.')
    expect(statusNote({ ...o, status: 'preparing', pickupAt: '2026-12-23T07:15:00Z' }, 5)).toBe('Being made now. Pickup at 14:15.')
  })
  test('a collected order thanks for what it earned', () => {
    expect(statusNote({ ...o, status: 'completed', pointsEarned: 8 })).toBe('Enjoy. You earned 8 points.')
    expect(statusNote({ ...o, status: 'completed' })).toBe('Enjoy your order.')
  })
})

test('four stages; none before the payment and after a stop', () => {
  expect((['received', 'confirmed', 'preparing', 'ready', 'completed'] as const).map(stageOf)).toEqual([0, 0, 1, 2, 3])
  expect((['awaiting_payment', 'cancelled', 'refunded'] as const).map(stageOf)).toEqual([null, null, null])
})
test('minutes left count down, and stop when they run out', () => {
  const at = '2026-12-23T07:00:00Z', after = (m: number) => new Date(Date.parse(at) + m * 60_000)
  expect(minutesLeft(at, 20, 5, after(0))).toBe(25)
  expect(minutesLeft(at, 20, 5, after(10.5))).toBe(15)
  expect(minutesLeft(at, 20, 0, after(19))).toBeNull()
})
test('an order in one line', () => {
  expect(orderNames([{ name: 'Latte', qty: 2 }, { name: 'French Fries', qty: 1 }])).toBe('2 Latte + French Fries')
})

describe('order again', () => {
  const milk = { name: 'Milk', required: true, default: 'Fresh', choices: [{ name: 'Fresh', price: 0 }, { name: 'Oat', price: 9000 }] }
  const item = (o: Partial<MenuItem> = {}): MenuItem => ({ id: 1, name: 'Latte', category: 'Coffee', desc: null, img: null, kind: 'drink', price: 42000, memberDiscount: 0, available: true, groups: [milk], pts: 12, isNew: false, ...o })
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

test('the strip on Home', () => {
  const o = { ref: 'EE-GMP-1223-014', status: 'received' as const, outlet: { id: 'gmp', name: 'E+E GMP' }, pickupAt: null }
  expect(liveText(o, 9)).toEqual({ title: 'No. 014, we have it', text: 'E+E GMP, about 9 minutes' })
  expect(liveText(o, null).text).toBe('E+E GMP')
  expect(liveText({ ...o, status: 'preparing', pickupAt: '2026-12-23T07:15:00Z' }, null)).toEqual({ title: 'No. 014, being made', text: 'E+E GMP, pickup at 14:15' })
  expect(liveText({ ...o, status: 'ready' }, null)).toEqual({ title: 'No. 014, ready to collect', text: 'E+E GMP, show this number' })
  expect(liveText({ ...o, status: 'awaiting_payment' }, null)).toEqual({ title: 'No. 014, waiting for payment', text: 'E+E GMP, open it to pay' })
})

test('the usuals: most ordered first, only what was collected', () => {
  const order = (status: 'completed' | 'cancelled', ...ids: [number, number][]) => ({ status, items: ids.map(([productId, qty]) => ({ productId, qty })) as OrderItem[] })
  expect(usualIds([order('completed', [1, 1], [2, 1]), order('cancelled', [4, 9]), order('completed', [2, 1], [3, 1])])).toEqual([2, 1, 3])
})
