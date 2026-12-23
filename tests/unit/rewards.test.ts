import { describe, expect, test } from 'vitest'
import type { MenuItem } from '@/lib/menu'
import { expiryText, pointsText, rewardItems, rulerMarks, tierProgress, tierQuarters, waiting } from '@/lib/rewards'

const item = (id: number, pts: number | null, o: Partial<MenuItem> = {}): MenuItem => ({ id, name: 'I' + id, category: 'Coffee', desc: null, img: null, kind: 'drink', price: 1, memberDiscount: 0, available: true, groups: [], pts, isNew: false, ...o })

test('rewards: what has a points price and is in stock, cheapest first', () => {
  const menu = { outlet: { id: 'gmp', name: 'G', sub: '' }, categories: [{ name: 'A', items: [item(1, 30), item(2, null), item(3, 12)] }, { name: 'B', items: [item(4, 5, { available: false }), item(5, 12)] }] }
  expect(rewardItems(menu).map((i) => i.id)).toEqual([3, 5, 1])
})

describe('tier', () => {
  test('progress runs from the tier the member has to the next one', () => {
    const tiers: [string, number][] = [['Bronze', 0], ['Silver', 100], ['Gold', 300]]
    expect(tierProgress(40, tiers)).toEqual({ share: 0.4, text: '60 more points to Silver' })
    expect(tierProgress(200, tiers)).toEqual({ share: 0.5, text: '100 more points to Gold' })
    expect(tierProgress(299, tiers).text).toBe('1 more point to Gold')
    expect(tierProgress(900, tiers)).toEqual({ share: 1, text: 'This is the highest tier.' })
  })
})

describe('points history', () => {
  const e = { at: '', kind: 'welcome', points: 50, outlet: null, orderRef: null, receiptNo: null, note: null }
  test('every kind of entry reads as a sentence', () => {
    expect(pointsText(e)).toBe('Welcome to E+E')
    expect(pointsText({ ...e, kind: 'order_earn', orderRef: 'EE-GMP-1222-014' })).toBe('Order 014')
    expect(pointsText({ ...e, kind: 'receipt_earn', receiptNo: 'GMP-1' })).toBe('Receipt GMP-1')
    expect(pointsText({ ...e, kind: 'redeem_hold', orderRef: 'EE-GMP-1222-014' })).toBe('Used in order 014')
    expect(pointsText({ ...e, kind: 'redeem_release', orderRef: 'EE-GMP-1222-014' })).toBe('Returned from order 014')
    expect(pointsText({ ...e, kind: 'redeem_counter' })).toBe('Used at the counter')
    expect(pointsText({ ...e, kind: 'earn_reverse', orderRef: 'EE-GMP-1222-014' })).toBe('Order 014 was refunded')
    expect(pointsText({ ...e, kind: 'birthday' })).toBe('Birthday reward')
    expect(pointsText({ ...e, kind: 'adjust', note: 'Double stamp' })).toBe('Double stamp')
    expect(pointsText({ ...e, kind: 'something new' })).toBe('Points')
  })
  test('expiry', () => {
    expect(expiryText(null, 0)).toBeNull()
    expect(expiryText('2026-12-31T17:00:00Z', 1)).toBe('1 point expires on 1 Jan 2027')
    expect(expiryText('2027-03-01T03:00:00Z', 20)).toBe('20 points expire on 1 Mar 2027')
  })
})

test('rewards that wait: full cards and the birthday month', () => {
  expect(waiting(7, 10, 'later', 50)).toBe(0)
  expect(waiting(21, 10, 'claimable', 50)).toBe(3)
  expect(waiting(0, 10, 'claimable', 0)).toBe(0) // birthday points are switched off
})
test('the ruler keeps its numbers apart and always shows the dearest', () => {
  expect(rulerMarks([14, 18, 32, 36, 38, 44, 46, 60])).toEqual([18, 32, 46, 60])
  expect(rulerMarks([12])).toEqual([12])
})
test('one quarter for the first tier, four for the last', () => {
  expect([0, 1, 2, 3].map((i) => tierQuarters(i, 4))).toEqual([1, 2, 3, 4])
  expect([0, 1].map((i) => tierQuarters(i, 2))).toEqual([1, 4])
  expect(tierQuarters(0, 1)).toBe(4)
})
