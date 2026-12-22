import { jakartaDate } from './slots'

export const PROMO_TYPES = ['percent', 'buy_x_get_y', 'second_cup', 'member_price'] as const
export type PromoType = (typeof PROMO_TYPES)[number]

/** A promo as stored. Dates are Jakarta days, both included; no products means every product; no outlet means every outlet. */
export type PromoRow = {
  id: number; name: string; title: string | null; type: PromoType
  value: number | null; buy_qty: number | null; get_qty: number | null
  product_ids: number[]; outlet_id: string | null; starts_on: string; ends_on: string; active: boolean
  banner_path: string | null; show_in_app: boolean; show_on_web: boolean
}

/** An offer on the whole bag. Member prices are not in here: they are a price per product. */
export type Promo = { id: number; name: string; type: Exclude<PromoType, 'member_price'>; value: number | null; buy: number | null; get: number | null; productIds: number[] }
/** A paid line: the list price of one piece, and what its options add. */
export type PaidLine = { productId: number; qty: number; price: number; extras: number }

export function runningPromos(rows: PromoRow[], outlet: string, now: Date): { promos: Promo[]; memberDiscount: Map<number, number> } {
  const today = jakartaDate(now)
  const promos: Promo[] = [], memberDiscount = new Map<number, number>()
  for (const r of rows) {
    if (!r.active || (r.outlet_id && r.outlet_id !== outlet) || today < r.starts_on || today > r.ends_on) continue
    if (r.type === 'member_price') for (const id of r.product_ids) memberDiscount.set(id, Math.max(memberDiscount.get(id) ?? 0, r.value ?? 0))
    else promos.push({ id: r.id, name: r.title || r.name, type: r.type, value: r.value, buy: r.buy_qty, get: r.get_qty, productIds: r.product_ids })
  }
  return { promos, memberDiscount }
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

/** What one offer takes off these lines. Options such as oat milk are never free in buy X get Y or on the second cup. */
export function promoSaving(p: Promo, lines: PaidLine[]): number {
  const own = lines.filter((l) => !p.productIds.length || p.productIds.includes(l.productId))
  if (p.type === 'percent') return Math.round(sum(own.map((l) => (l.price + l.extras) * l.qty)) * (p.value ?? 0) / 100)
  const cheapest = own.flatMap((l) => Array<number>(l.qty).fill(l.price)).sort((a, b) => a - b)
  if (p.type === 'second_cup') return Math.round(sum(cheapest.slice(0, Math.floor(cheapest.length / 2))) * (p.value ?? 0) / 100)
  const buy = p.buy ?? 0, get = p.get ?? 0
  return buy > 0 && get > 0 ? sum(cheapest.slice(0, Math.floor(cheapest.length / (buy + get)) * get)) : 0
}

/** The offer that saves the most, if it beats `over`. On a tie the oldest promo wins, so the answer never flips. */
export function bestPromo(promos: Promo[], lines: PaidLine[], over: number): { id: number; name: string; discount: number } | null {
  let best: { id: number; name: string; discount: number } | null = null
  for (const p of [...promos].sort((a, b) => a.id - b.id)) {
    const discount = promoSaving(p, lines)
    if (discount > (best?.discount ?? over)) best = { id: p.id, name: p.name, discount }
  }
  return best
}
