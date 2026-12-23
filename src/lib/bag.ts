'use client'
import { useCallback, useSyncExternalStore } from 'react'
import type { BagLine } from './pricing'

export type Bag = { outlet: string | null; lines: BagLine[]; conflict?: string }
export type BagAction =
  | { type: 'add'; outlet: string; line: Omit<BagLine, 'key'> }
  | { type: 'qty'; key: string; delta: number }
  | { type: 'remove'; key: string }
  | { type: 'replace'; key: string; line: Omit<BagLine, 'key'> }
  | { type: 'sync'; drop: number[]; dropFree?: number[]; reprice: { productId: number; from: number; to: number }[] }
  | { type: 'clear' }
  /** The customer wants another outlet while the bag is full: ask first. */
  | { type: 'ask'; outlet: string }
  | { type: 'dismissConflict' }

const STORAGE_KEY = 'ee_bag_v1'
const MAX_QTY = 20
const EMPTY: Bag = { outlet: null, lines: [] }

export function lineKey(l: Omit<BagLine, 'key'>): string {
  const ops = l.options.map((o) => `${o.group}=${o.choice}`).sort().join('&')
  return `${l.productId}|${ops}|${l.note}${l.free ? '|free' : ''}`
}

const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n)))
const settle = (lines: BagLine[], s: Bag): Bag => (lines.length ? { ...s, lines } : { outlet: null, lines: [] })

export function bagReducer(s: Bag, a: BagAction): Bag {
  switch (a.type) {
    case 'add': {
      if (s.lines.length && s.outlet !== a.outlet) return { ...s, conflict: a.outlet }
      const key = lineKey(a.line)
      const hit = s.lines.find((l) => l.key === key)
      const lines = hit
        ? s.lines.map((l) => (l === hit ? { ...l, qty: clamp(l.qty + a.line.qty) } : l))
        : [...s.lines, { ...a.line, key, qty: clamp(a.line.qty) }]
      return { outlet: a.outlet, lines }
    }
    case 'qty': {
      const lines = s.lines.flatMap((l) => {
        if (l.key !== a.key) return [l]
        const q = l.qty + a.delta
        return q <= 0 ? [] : [{ ...l, qty: Math.min(MAX_QTY, q) }]
      })
      return settle(lines, s)
    }
    case 'remove': return settle(s.lines.filter((l) => l.key !== a.key), s)
    case 'replace': {
      const at = s.lines.findIndex((l) => l.key === a.key)
      // A redeemed line is bought with points as it stands: it cannot be edited, and an edit can never turn it into a paid line.
      if (at < 0 || s.lines[at].free || a.line.free) return s
      const key = lineKey(a.line)
      const dup = s.lines.findIndex((l, i) => i !== at && l.key === key)
      const lines = dup >= 0
        ? s.lines.flatMap((l, i) => (i === at ? [] : i === dup ? [{ ...l, qty: clamp(l.qty + a.line.qty) }] : [l]))
        : s.lines.map((l, i) => (i === at ? { ...a.line, key, qty: clamp(a.line.qty) } : l))
      return { ...s, lines }
    }
    case 'sync': {
      let changed = false
      const lines = s.lines.flatMap((l) => {
        if (a.drop.includes(l.productId) || (l.free && a.dropFree?.includes(l.productId))) { changed = true; return [] }
        const r = a.reprice.find((x) => x.productId === l.productId && x.from === l.seenUnitPrice)
        if (!r) return [l]
        changed = true
        return [{ ...l, seenUnitPrice: r.to }]
      })
      return changed ? settle(lines, s) : s
    }
    case 'clear': return EMPTY
    case 'ask': return s.lines.length && s.outlet !== a.outlet ? { ...s, conflict: a.outlet } : s
    case 'dismissConflict': return { outlet: s.outlet, lines: s.lines }
  }
}

/** Pure so it can be tested in node; any shape problem yields an empty bag. */
export function parseBag(raw: string | null): Bag {
  if (!raw) return EMPTY
  try {
    const v = JSON.parse(raw)
    if (!v || !Array.isArray(v.lines) || (v.outlet !== null && typeof v.outlet !== 'string')) return EMPTY
    return typeof v.conflict === 'string' ? { outlet: v.outlet, lines: v.lines, conflict: v.conflict } : { outlet: v.outlet, lines: v.lines }
  } catch { return EMPTY }
}

let cachedRaw: string | null | undefined
let cached: Bag = EMPTY
const listeners = new Set<() => void>()

function snapshot(): Bag {
  let raw: string | null = null
  try { raw = localStorage.getItem(STORAGE_KEY) } catch { /* storage blocked: empty bag */ }
  if (raw !== cachedRaw) { cachedRaw = raw; cached = parseBag(raw) }
  return cached
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY || e.key === null) cb() }
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(cb); window.removeEventListener('storage', onStorage) }
}

export function useBag(): [Bag, (a: BagAction) => void] {
  const bag = useSyncExternalStore(subscribe, snapshot, () => EMPTY)
  const dispatch = useCallback((a: BagAction) => {
    const next = bagReducer(snapshot(), a)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* private mode: bag lasts until reload */ }
    listeners.forEach((l) => l())
  }, [])
  return [bag, dispatch]
}
