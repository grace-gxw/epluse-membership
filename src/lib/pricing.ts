import type { Choice } from './options'
import { bestPromo, type PaidLine, type Promo } from './promos'

export type CatalogueItem = { id: number; name: string; price: number; available: boolean; archived: boolean
  orderable: boolean; ingredientCost: number | null; memberDiscount: number }
export type BagLine = { key: string; productId: number; qty: number; options: Choice[]; note: string; free: boolean; seenUnitPrice: number }
export type Notice = { kind: 'removed' | 'sold_out' | 'price_changed' | 'not_redeemable'; productId: number; name: string; from?: number; to?: number }
export type PricedLine = BagLine & { name: string; unitPrice: number; pointsCost: number }

export function unitPrice(item: CatalogueItem, options: Choice[], free: boolean, isMember: boolean): number {
  const extras = options.reduce((s, o) => s + o.price, 0)
  if (free) return extras
  return item.price + extras - (isMember ? Math.min(item.memberDiscount, item.price) : 0)
}

/** Points that buy one item: its ingredient cost, to the nearest point. Null when it has no cost, so it cannot be redeemed. */
export function pointsPrice(ingredientCost: number | null, divisor: number): number | null {
  return ingredientCost && ingredientCost > 0 ? Math.max(1, Math.round(ingredientCost / divisor)) : null
}

export function pointsEarned(total: number, fee: number, earnRate: number): number {
  return Math.max(0, Math.floor((total - fee) / earnRate))
}

/** Prices a bag. Offers are never combined: either the member prices count, or the one promo that saves more than they do. */
export function priceBag(lines: BagLine[], items: Map<number, CatalogueItem>, s: { fee: number; divisor: number; isMember: boolean; promos: Promo[] }) {
  const priced: { line: PricedLine; full: number }[] = []
  const paidLines: PaidLine[] = []
  const notices: Notice[] = []
  let subtotal = 0, memberDiscount = 0, pointsUsed = 0
  for (const l of lines) {
    const item = items.get(l.productId)
    if (!item || item.archived) {
      notices.push({ kind: 'removed', productId: l.productId, name: item?.name ?? '' })
      continue
    }
    const cost = l.free ? pointsPrice(item.ingredientCost, s.divisor) : 0
    if (cost === null) {
      notices.push({ kind: 'not_redeemable', productId: l.productId, name: item.name })
      continue
    }
    if (!item.available) notices.push({ kind: 'sold_out', productId: l.productId, name: item.name })
    // The menu shows the member price, so that is the price the customer has seen.
    const paid = unitPrice(item, l.options, l.free, s.isMember)
    if (paid !== l.seenUnitPrice) notices.push({ kind: 'price_changed', productId: l.productId, name: item.name, from: l.seenUnitPrice, to: paid })
    const full = unitPrice(item, l.options, l.free, false)
    subtotal += full * l.qty
    memberDiscount += (full - paid) * l.qty
    pointsUsed += cost * l.qty
    if (!l.free) paidLines.push({ productId: l.productId, qty: l.qty, price: item.price, extras: full - item.price })
    priced.push({ line: { ...l, name: item.name, unitPrice: paid, pointsCost: cost }, full })
  }
  const promo = bestPromo(s.promos, paidLines, memberDiscount)
  if (promo) memberDiscount = 0
  const promoDiscount = promo?.discount ?? 0
  const fee = priced.length ? s.fee : 0
  return {
    lines: priced.map(({ line, full }) => (promo ? { ...line, unitPrice: full } : line)),
    subtotal, memberDiscount, promo: promo && { id: promo.id, name: promo.name }, promoDiscount, fee,
    total: subtotal - memberDiscount - promoDiscount + fee, pointsUsed, notices,
  }
}
