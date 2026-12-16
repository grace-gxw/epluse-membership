import type { Choice } from './options'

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

export function pointsPrice(ingredientCost: number | null, divisor: number): number | null {
  return ingredientCost && ingredientCost > 0 ? Math.max(1, Math.ceil(ingredientCost / divisor)) : null
}

export function pointsEarned(total: number, fee: number, earnRate: number): number {
  return Math.max(0, Math.floor((total - fee) / earnRate))
}

export function priceBag(lines: BagLine[], items: Map<number, CatalogueItem>, s: { fee: number; divisor: number; isMember: boolean }) {
  const out: PricedLine[] = []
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
    const paid = unitPrice(item, l.options, l.free, s.isMember)
    if (paid !== l.seenUnitPrice) notices.push({ kind: 'price_changed', productId: l.productId, name: item.name, from: l.seenUnitPrice, to: paid })
    const full = unitPrice(item, l.options, l.free, false)
    subtotal += full * l.qty
    memberDiscount += (full - paid) * l.qty
    pointsUsed += cost * l.qty
    out.push({ ...l, name: item.name, unitPrice: paid, pointsCost: cost })
  }
  const fee = out.length ? s.fee : 0
  return { lines: out, subtotal, memberDiscount, fee, total: subtotal - memberDiscount + fee, pointsUsed, notices }
}
