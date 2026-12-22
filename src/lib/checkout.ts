import { errorMessage } from './errors'
import { rp } from './money'
import { isPickupPhone } from './phone'
import type { BagLine, Notice } from './pricing'

export type PlaceResult = { ok: true; ref: string; redirectUrl?: string } | { ok: false; error: string; notices?: Notice[] }

/** What a result asks the page to do. */
export type Outcome =
  | { kind: 'redirect'; url: string; ref: string }
  | { kind: 'done'; ref: string }
  | { kind: 'changed'; notices: Notice[] }
  | { kind: 'login' }
  | { kind: 'error'; message: string }

export function outcomeOf(r: PlaceResult, payment: 'gateway' | 'counter'): Outcome {
  if (r.ok) return payment === 'gateway' && r.redirectUrl ? { kind: 'redirect', url: r.redirectUrl, ref: r.ref } : { kind: 'done', ref: r.ref }
  if (r.error === 'changed') return { kind: 'changed', notices: r.notices ?? [] }
  if (r.error === 'login') return { kind: 'login' }
  return { kind: 'error', message: errorMessage(r.error) }
}

/** The key lives until the server has answered. Only a call that threw (no answer) may be retried with the same key. */
export type Attempt = 'threw' | 'responded' | 'bag-changed'
export const keyAfter = (key: string | null, e: Attempt): string | null => (e === 'threw' ? key : null)
/** After a call that threw: the key comes back only if the bag is still the one that was sent. */
export const restoreKey = (key: string, sentSig: string, nowSig: string): string | null => (sentSig === nowSig ? keyAfter(key, 'threw') : null)
export const keyFor = (key: string | null, fresh: () => string = () => crypto.randomUUID()): string => key ?? fresh()

export function pickupError(name: string, phone: string): string | null {
  const n = name.trim()
  return n.length >= 1 && n.length <= 60 && isPickupPhone(phone) ? null : 'Add a pickup name and a valid phone number.'
}

export function noticeText(n: Notice, fallbackName = 'An item'): string {
  const name = n.name || fallbackName
  switch (n.kind) {
    case 'removed': return `${name} is no longer on the menu`
    case 'sold_out': return `${name} is sold out right now`
    case 'price_changed': return `${name} is now ${rp(n.to ?? 0)} (was ${rp(n.from ?? 0)})`
    case 'not_redeemable': return `${name} has no points price right now`
  }
}

export const headsUp = (notes: string[]): string => (notes.length ? 'Heads up: ' + notes.join('. ') + '.' : '')

/** Sold-out lines stay in the bag (checkout is blocked); everything else changes the bag. */
export function splitNotices(ns: Notice[]) {
  return {
    soldOut: ns.filter((n) => n.kind === 'sold_out'),
    changes: ns.filter((n) => n.kind !== 'sold_out'),
    /** Products that left the menu: every line of them goes. */
    drop: ns.filter((n) => n.kind === 'removed').map((n) => n.productId),
    /** No points price: only the redeemed line goes, paid lines of the same product stay. */
    dropFree: ns.filter((n) => n.kind === 'not_redeemable').map((n) => n.productId),
    reprice: ns.filter((n) => n.kind === 'price_changed').map((n) => ({ productId: n.productId, from: n.from ?? 0, to: n.to ?? 0 })),
  }
}

/** Choices with their extra price, then the note in curly quotes: the chips under a bag line. */
export function optionParts(l: Pick<BagLine, 'options' | 'note'>): string[] {
  return [...l.options.map((o) => o.choice + (o.price ? ' +' + rp(o.price) : '')), ...(l.note ? [`“${l.note}”`] : [])]
}

/** `2026-12-16T18:15:00+07:00` is already Jakarta time, so the clock is a slice. */
export const slotLabel = (iso: string): string => iso.slice(11, 16)

/** Stand-in totals from the prices the customer saw, until the server's own arrive. */
export function localTotals(lines: Pick<BagLine, 'qty' | 'seenUnitPrice'>[], fee: number, earnRate: number) {
  const subtotal = lines.reduce((s, l) => s + l.seenUnitPrice * l.qty, 0)
  const f = lines.length ? fee : 0
  return { subtotal, fee: f, total: subtotal + f, pointsEarned: Math.max(0, Math.floor(subtotal / earnRate)) }
}
