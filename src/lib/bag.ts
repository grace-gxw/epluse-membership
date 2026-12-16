'use client'
import { useCallback, useSyncExternalStore } from 'react'
import type { BagLine } from './pricing'

export type Bag = { outlet: string | null; lines: BagLine[]; conflict?: string }
export type BagAction =
  | { type: 'add'; outlet: string; line: Omit<BagLine, 'key'> }
  | { type: 'qty'; key: string; delta: number }
  | { type: 'remove'; key: string }
  | { type: 'clear' }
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
    case 'clear': return EMPTY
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
