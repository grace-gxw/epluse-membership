import { describe, expect, test } from 'vitest'
import {
  headsUp, keyAfter, keyFor, restoreKey, localTotals, noticeText, optionParts, outcomeOf, pickupError, slotLabel, splitNotices,
} from '@/lib/checkout'
import type { BagLine, Notice } from '@/lib/pricing'

const line = (o: Partial<BagLine> = {}): BagLine => ({ key: 'k', productId: 1, qty: 1, options: [], note: '', free: false, seenUnitPrice: 42000, ...o })

describe('idempotency key', () => {
  test('the first attempt makes a key and a retry after a thrown call keeps it', () => {
    const k = keyFor(null, () => 'a')
    expect(k).toBe('a')
    expect(keyAfter(k, 'threw')).toBe('a')
    expect(keyFor(keyAfter(k, 'threw'), () => 'b')).toBe('a')
  })
  test('any response, ok or error, and any bag change ends the key', () => {
    expect(keyAfter('a', 'responded')).toBeNull()
    expect(keyAfter('a', 'bag-changed')).toBeNull()
    expect(keyFor(keyAfter('a', 'responded'), () => 'b')).toBe('b')
  })
})

describe('key after a call that threw', () => {
  test('comes back when the bag is the one that was sent', () => {
    expect(restoreKey('a', 'bag1', 'bag1')).toBe('a')
  })
  test('does not come back when the bag changed while the request was pending', () => {
    expect(restoreKey('a', 'bag1', 'bag2')).toBeNull()
  })
})

describe('what a placeOrder result does', () => {
  const notice: Notice = { kind: 'sold_out', productId: 1, name: 'Latte' }
  test('gateway with a redirect URL goes to the payment page', () => {
    expect(outcomeOf({ ok: true, ref: 'EE-GMP-1216-001', redirectUrl: 'https://pay.test/x' }, 'gateway')).toEqual({ kind: 'redirect', url: 'https://pay.test/x', ref: 'EE-GMP-1216-001' })
  })
  test('gateway without a URL, and counter, go to the order', () => {
    expect(outcomeOf({ ok: true, ref: 'R1' }, 'gateway')).toEqual({ kind: 'done', ref: 'R1' })
    expect(outcomeOf({ ok: true, ref: 'R2' }, 'counter')).toEqual({ kind: 'done', ref: 'R2' })
    expect(outcomeOf({ ok: true, ref: 'R3', redirectUrl: 'https://pay.test/x' }, 'counter')).toEqual({ kind: 'done', ref: 'R3' })
  })
  test('changed keeps the notices, login keeps the bag, anything else is plain text', () => {
    expect(outcomeOf({ ok: false, error: 'changed', notices: [notice] }, 'counter')).toEqual({ kind: 'changed', notices: [notice] })
    expect(outcomeOf({ ok: false, error: 'changed' }, 'counter')).toEqual({ kind: 'changed', notices: [] })
    expect(outcomeOf({ ok: false, error: 'login' }, 'counter')).toEqual({ kind: 'login' })
    expect(outcomeOf({ ok: false, error: 'ordering_unavailable' }, 'counter')).toEqual({ kind: 'error', message: 'Ordering opens soon.' })
    expect(outcomeOf({ ok: false, error: 'something_raw_from_postgres' }, 'counter')).toEqual({ kind: 'error', message: 'Something went wrong. Try again.' })
  })
})

describe('pickup details', () => {
  test('a name of 1 to 60 characters and a pickup phone are enough', () => {
    expect(pickupError('Rina', '0812-3456 7890')).toBeNull()
    expect(pickupError('  ', '081234567890')).not.toBeNull()
    expect(pickupError('x'.repeat(61), '081234567890')).not.toBeNull()
    expect(pickupError('x'.repeat(60), '081234567890')).toBeNull()
    expect(pickupError('Rina', '12345')).not.toBeNull()
    expect(pickupError('Rina', '')).not.toBeNull()
  })
})

describe('notices', () => {
  test('each kind reads like the prototype', () => {
    expect(noticeText({ kind: 'removed', productId: 1, name: 'Latte' })).toBe('Latte is no longer on the menu')
    expect(noticeText({ kind: 'sold_out', productId: 1, name: 'Latte' })).toBe('Latte is sold out right now')
    expect(noticeText({ kind: 'price_changed', productId: 1, name: 'Latte', from: 42000, to: 45000 })).toBe('Latte is now Rp45.000 (was Rp42.000)')
    expect(noticeText({ kind: 'not_redeemable', productId: 1, name: 'Latte' })).toBe('Latte has no points price right now')
  })
  test('a notice without a name falls back to the one the page knows', () => {
    expect(noticeText({ kind: 'removed', productId: 9, name: '' }, 'Cake')).toBe('Cake is no longer on the menu')
    expect(noticeText({ kind: 'removed', productId: 9, name: '' })).toBe('An item is no longer on the menu')
  })
  test('heads up joins the sentences', () => {
    expect(headsUp(['A is sold out right now', 'B is no longer on the menu'])).toBe('Heads up: A is sold out right now. B is no longer on the menu.')
    expect(headsUp([])).toBe('')
  })
  test('sold-out stays in the bag; the rest change it', () => {
    const n: Notice[] = [
      { kind: 'sold_out', productId: 1, name: 'A' }, { kind: 'removed', productId: 2, name: 'B' },
      { kind: 'not_redeemable', productId: 3, name: 'C' }, { kind: 'price_changed', productId: 4, name: 'D', from: 1, to: 2 },
    ]
    const s = splitNotices(n)
    expect(s.soldOut.map((x) => x.productId)).toEqual([1])
    expect(s.drop).toEqual([2])
    expect(s.dropFree).toEqual([3])
    expect(s.reprice).toEqual([{ productId: 4, from: 1, to: 2 }])
    expect(s.changes.map((x) => x.productId)).toEqual([2, 3, 4])
  })
})

describe('what a line shows', () => {
  test('options with their price, then the note in curly quotes', () => {
    const l = line({ options: [{ group: 'Temperature', choice: 'Iced', price: 0 }, { group: 'Milk', choice: 'Oat Milk', price: 9000 }], note: 'less foam' })
    expect(optionParts(l)).toEqual(['Iced', 'Oat Milk +Rp9.000', '“less foam”'])
    expect(optionParts(line())).toEqual([])
  })
  test('a slot is shown as its Jakarta clock time', () => {
    expect(slotLabel('2026-12-16T18:15:00+07:00')).toBe('18:15')
  })
})

describe('totals while the server has not answered yet', () => {
  test('Latte with Oat Milk twice is Rp102.000 with no fee', () => {
    const t = localTotals([line({ qty: 2, seenUnitPrice: 51000 })], 0, 10000)
    expect(t).toEqual({ subtotal: 102000, fee: 0, total: 102000, pointsEarned: 10 })
  })
  test('the fee is on top and does not earn points', () => {
    const t = localTotals([line({ qty: 1, seenUnitPrice: 20000 })], 2000, 10000)
    expect(t).toEqual({ subtotal: 20000, fee: 2000, total: 22000, pointsEarned: 2 })
  })
  test('an empty bag has no fee', () => {
    expect(localTotals([], 2000, 10000)).toEqual({ subtotal: 0, fee: 0, total: 0, pointsEarned: 0 })
  })
})
