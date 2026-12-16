import { describe, expect, it } from 'vitest'
import { bagReducer, lineKey, parseBag, type Bag } from '@/lib/bag'

const latte = { productId: 1, qty: 2, options: [{ group: 'Milk', choice: 'Oat', price: 5000 }], note: '', free: false, seenUnitPrice: 37000 }
const empty: Bag = { outlet: null, lines: [] }

describe('bagReducer', () => {
  it('merges an existing key and caps the quantity at 20', () => {
    let s = bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte })
    s = bagReducer(s, { type: 'add', outlet: 'gmp', line: { ...latte, qty: 19 } })
    expect(s.lines).toHaveLength(1)
    expect(s.lines[0].qty).toBe(20)
    expect(s.lines[0].key).toBe(lineKey(latte))
  })

  it('leaves lines untouched and flags a conflict when adding from another outlet', () => {
    const s = bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte })
    const t = bagReducer(s, { type: 'add', outlet: 'tri', line: { ...latte, productId: 2 } })
    expect(t.lines).toEqual(s.lines)
    expect(t.outlet).toBe('gmp')
    expect(t.conflict).toBe('tri')
    expect(bagReducer(t, { type: 'dismissConflict' }).conflict).toBeUndefined()
  })

  it('removes a line when qty drops to zero and resets the outlet when the bag empties', () => {
    const s = bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte })
    const t = bagReducer(s, { type: 'qty', key: s.lines[0].key, delta: -20 })
    expect(t).toEqual(empty)
  })

  it('builds keys from sorted options, note and free flag', () => {
    const o = [{ group: 'B', choice: 'y', price: 0 }, { group: 'A', choice: 'x', price: 0 }]
    expect(lineKey({ ...latte, options: o, note: 'hi', free: true })).toBe('1|A=x&B=y|hi|free')
  })
})

describe('parseBag', () => {
  it('round-trips a conflict through storage', () => {
    const s = bagReducer(bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte }), { type: 'add', outlet: 'tri', line: latte })
    expect(parseBag(JSON.stringify(s)).conflict).toBe('tri')
  })

  it('falls back to an empty bag on corrupt or malformed storage', () => {
    expect(parseBag('{nope')).toEqual(empty)
    expect(parseBag(null)).toEqual(empty)
    expect(parseBag('{"outlet":3,"lines":"x"}')).toEqual(empty)
  })
})
