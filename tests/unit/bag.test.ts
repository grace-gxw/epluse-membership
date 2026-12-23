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

  it('asks before the customer goes to another outlet, unless the bag is empty', () => {
    const s = bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte })
    expect(bagReducer(s, { type: 'ask', outlet: 'tri' })).toEqual({ ...s, conflict: 'tri' })
    expect(bagReducer(s, { type: 'ask', outlet: 'gmp' })).toBe(s)
    expect(bagReducer(empty, { type: 'ask', outlet: 'tri' })).toBe(empty)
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

describe('replace (edit a line in place)', () => {
  const two = (): Bag => bagReducer(bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte }), { type: 'add', outlet: 'gmp', line: { ...latte, productId: 2, options: [] } })
  it('swaps the line where it stands and re-keys it', () => {
    const s = two()
    const t = bagReducer(s, { type: 'replace', key: s.lines[0].key, line: { ...latte, qty: 3, options: [], note: 'warm' } })
    expect(t.lines).toHaveLength(2)
    expect(t.lines[0]).toMatchObject({ productId: 1, qty: 3, note: 'warm', key: lineKey({ ...latte, options: [], note: 'warm' }) })
    expect(t.lines[1]).toEqual(s.lines[1])
  })
  it('merges into an identical line and keeps quantity within 20', () => {
    const s = two()
    const t = bagReducer(s, { type: 'replace', key: s.lines[0].key, line: { ...s.lines[1], qty: 19 } })
    expect(t.lines).toHaveLength(1)
    expect(t.lines[0].qty).toBe(20)
  })
  it('ignores an unknown key', () => {
    const s = two()
    expect(bagReducer(s, { type: 'replace', key: 'nope', line: latte })).toBe(s)
  })
})

describe('sync (apply what pricing found)', () => {
  const s = bagReducer(bagReducer(empty, { type: 'add', outlet: 'gmp', line: latte }), { type: 'add', outlet: 'gmp', line: { ...latte, productId: 2, options: [], seenUnitPrice: 30000 } })
  it('drops products and updates a seen price only where it matches', () => {
    const t = bagReducer(s, { type: 'sync', drop: [2], reprice: [{ productId: 1, from: 37000, to: 40000 }, { productId: 1, from: 1, to: 2 }] })
    expect(t.lines.map((l) => [l.productId, l.seenUnitPrice])).toEqual([[1, 40000]])
  })
  it('empties the bag when every line is dropped', () => {
    expect(bagReducer(s, { type: 'sync', drop: [1, 2], reprice: [] })).toEqual(empty)
  })
  it('returns the same bag when nothing applies', () => {
    expect(bagReducer(s, { type: 'sync', drop: [], reprice: [] })).toBe(s)
  })
})

describe('redeemed lines', () => {
  const free = { ...latte, free: true, options: [], seenUnitPrice: 0 }
  const s = bagReducer(bagReducer(empty, { type: 'add', outlet: 'gmp', line: free }), { type: 'add', outlet: 'gmp', line: latte })
  it('cannot be edited, and an edit can never make a free line paid', () => {
    expect(bagReducer(s, { type: 'replace', key: s.lines[0].key, line: { ...latte, free: false } })).toBe(s)
    expect(bagReducer(s, { type: 'replace', key: s.lines[0].key, line: free })).toBe(s)
  })
  it('a paid line cannot be edited into a free one either', () => {
    expect(bagReducer(s, { type: 'replace', key: s.lines[1].key, line: free })).toBe(s)
  })
  it('sync with dropFree removes the free line and keeps the paid line of the same product', () => {
    const t = bagReducer(s, { type: 'sync', drop: [], dropFree: [1], reprice: [] })
    expect(t.lines.map((l) => l.free)).toEqual([false])
  })
})
