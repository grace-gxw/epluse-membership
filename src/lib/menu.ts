import { NEW_IDS } from '@/content/home'
import type { CategoryRow, ProductRow } from './file-data'
import { validateChoices, type Choice, type OptionGroup } from './options'
import { pointsPrice, unitPrice, type BagLine, type CatalogueItem } from './pricing'

export const MAX_QTY = 20
export const MAX_NOTE = 140
/** The item behind the oat milk choice of every drink: its price is the extra charge. By number, because management can rename it. Nobody orders it by itself, so the menu leaves it out. */
export const OAT_MILK = 2027

/** One orderable product at one outlet, as the menu pages need it. Plain data, so it can cross to the client. */
export type MenuItem = {
  id: number; name: string; category: string; desc: string | null; img: string | null
  kind: 'drink' | 'food'
  price: number; memberDiscount: number; available: boolean
  groups: OptionGroup[]
  /** Points that buy one item, or null when it cannot be redeemed. */
  pts: number | null
  isNew: boolean
}
export type MenuCategory = { name: string; items: MenuItem[] }
export type MenuData = { outlet: { id: string; name: string; sub: string }; categories: MenuCategory[] }

export function buildMenu(d: {
  outlet: { id: string; name: string; short_name: string }
  categories: CategoryRow[]; products: ProductRow[]
  items: Map<number, CatalogueItem>; groups: Map<number, OptionGroup[]>; pointsDivisor: number
}): MenuData {
  const categories: MenuCategory[] = []
  for (const c of [...d.categories].filter((c) => !c.hidden).sort((a, b) => a.sort - b.sort)) {
    const items: MenuItem[] = []
    for (const p of d.products) {
      const it = d.items.get(p.id)
      // Display-only products (cakes, pastries) have no price at an outlet and are not listed.
      if (p.category_id !== c.id || !it || !it.orderable || it.archived || p.kind === 'display' || p.id === OAT_MILK) continue
      items.push({
        id: p.id, name: it.name, category: c.name, desc: p.description, img: p.image_path, kind: p.kind,
        price: it.price, memberDiscount: it.memberDiscount, available: it.available,
        groups: d.groups.get(p.id) ?? [],
        pts: pointsPrice(it.ingredientCost, d.pointsDivisor),
        isNew: NEW_IDS.includes(p.id),
      })
    }
    if (items.length) categories.push({ name: c.name, items })
  }
  return { outlet: { id: d.outlet.id, name: d.outlet.name, sub: d.outlet.short_name }, categories }
}

export const flatItems = (m: MenuData): MenuItem[] => m.categories.flatMap((c) => c.items)

/** Items whose name contains the query, categories left empty are dropped. */
export function searchMenu(cats: MenuCategory[], q: string): MenuCategory[] {
  const s = q.trim().toLowerCase()
  if (!s) return cats
  return cats.map((c) => ({ ...c, items: c.items.filter((i) => i.name.toLowerCase().includes(s)) })).filter((c) => c.items.length)
}

const asItem = (m: MenuItem): CatalogueItem => ({ id: m.id, name: m.name, price: m.price, available: m.available, archived: false,
  orderable: true, ingredientCost: null, memberDiscount: m.memberDiscount })

/** Price of one item with these choices, for this visitor. */
export const priceOf = (m: MenuItem, options: Choice[], free: boolean, isMember: boolean) => unitPrice(asItem(m), options, free, isMember)

/** What the member price saves on the bare item, never more than the price. */
export const memberOff = (m: Pick<MenuItem, 'price' | 'memberDiscount'>) => Math.min(m.memberDiscount, m.price)

export type Selection = Record<string, string>

/** Required groups start on their default; staff-written required groups without a default start empty. */
export function defaultSelection(groups: OptionGroup[]): Selection {
  const sel: Selection = {}
  for (const g of groups) if (g.required && g.default && g.choices.some((c) => c.name === g.default)) sel[g.name] = g.default
  return sel
}

/** The panel choices a saved line stands for. Groups the line has no choice for start on their default. */
export function selectionOf(groups: OptionGroup[], options: Choice[]): Selection {
  const sel = defaultSelection(groups)
  for (const g of groups) {
    const o = options.find((x) => x.group === g.name)
    if (o && g.choices.some((c) => c.name === o.choice)) sel[g.name] = o.choice
  }
  return sel
}

const isHot = (sel: Selection) => sel.Temperature === 'Hot'

/** The choices a selection stands for, in group order. Ice is dropped for hot drinks. */
export function choicesOf(groups: OptionGroup[], sel: Selection): Choice[] {
  const out: Choice[] = []
  for (const g of groups) {
    if (g.name === 'Ice' && isHot(sel)) continue
    const c = g.choices.find((x) => x.name === sel[g.name])
    if (c) out.push({ group: g.name, choice: c.name, price: c.price })
  }
  return out
}

/** What is wrong with a line of the bag today, or null. The server refuses such an order, so the customer has to change it first. */
export function lineProblem(m: MenuItem, l: Pick<BagLine, 'options'>): string | null {
  if (!m.available) return 'Sold out today'
  for (const o of l.options) {
    const now = m.groups.find((g) => g.name === o.group)?.choices.find((c) => c.name === o.choice)
    if (!now) return `${o.choice} is not available today`
    if (now.price !== o.price) return `${o.choice} has a new price, choose it again`
  }
  return null
}

export function buildLine(m: MenuItem, sel: Selection, qty: number, note: string, o: { free?: boolean; isMember: boolean }):
  { line: Omit<BagLine, 'key'>; error: string | null } {
  const options = choicesOf(m.groups, sel)
  const free = !!o.free
  return {
    line: { productId: m.id, qty: Math.min(MAX_QTY, Math.max(1, Math.floor(qty) || 1)), options, note: note.trim().slice(0, MAX_NOTE), free,
      seenUnitPrice: priceOf(m, options, free, o.isMember) },
    error: validateChoices(m.groups, options),
  }
}

export type Redeem =
  | { kind: 'none' }
  | { kind: 'guest'; pts: number }
  | { kind: 'ok'; pts: number }
  | { kind: 'short'; pts: number; need: number }

/** `committed` is what free lines already in the bag will cost. The button only works for a member who can pay the whole price. */
export function redeemState(pts: number | null, member: { balance: number } | null, committed: number): Redeem {
  if (pts === null) return { kind: 'none' }
  if (!member) return { kind: 'guest', pts }
  const left = member.balance - committed
  return left >= pts ? { kind: 'ok', pts } : { kind: 'short', pts, need: pts - left }
}

export const committedPoints = (lines: Pick<BagLine, 'productId' | 'qty' | 'free'>[], pts: Record<number, number>) =>
  lines.reduce((s, l) => s + (l.free ? (pts[l.productId] ?? 0) * l.qty : 0), 0)

/** Manual pair first, then the best sellers together; only what is on sale here, at most three. */
export function mergePairs(productId: number, manual: number | null, ranked: number[], onSale: Set<number>): number[] {
  return [...new Set([...(manual ? [manual] : []), ...ranked])].filter((id) => id !== productId && onSale.has(id)).slice(0, 3)
}
