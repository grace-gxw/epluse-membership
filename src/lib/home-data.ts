import type { CategoryRow, OutletProductRow, OutletRow, ProductRow } from './file-data'
import { rp } from './money'
import { SIGNATURE_IDS, SWEET_FOCUS, SWEET_HI, SWEET_TABS, PERK_PHOTO_IDS, INVITE_PHOTO_ID } from '@/content/home'

export type Kind = 'drink' | 'food' | 'display'
/** A line in Sweet Moments. `ord` rows can be ordered and link to the menu; the others are shown only. */
export type SweetRow = { id: number; name: string; desc: string | null; img: string; pr: string; ord: boolean; kind: Kind; focus: [number, number, number] }
export type IndexItem = { id: number; name: string; price: string; img: string | null; kind: Kind }
export type IndexGroup = { name: string; items: IndexItem[] }
export type OutletLine = { id: string; name: string; city: string }
/** What depends on an outlet's own prices and availability. */
export type OutletView = { tabs: { key: string; label: string; rows: SweetRow[] }[]; signature: SweetRow[]; index: { groups: IndexGroup[]; items: number; categories: number } }
export type HomeData = {
  outlets: OutletLine[]
  byOutlet: Record<string, OutletView>
  photos: { perk: string[]; invite: string | null }
}

/** The view for the outlet being browsed, or for the default one when it is unknown (or there is no bag yet). */
export function viewFor(home: Pick<HomeData, 'byOutlet'>, outlet: string | null, fallback: string): { id: string; view: OutletView } {
  const id = outlet && home.byOutlet[outlet] ? outlet : fallback
  return { id, view: home.byOutlet[id] }
}

const NUMBER_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export const placesLine = (n: number) => `${NUMBER_WORDS[n] ?? n} ${n === 1 ? 'place' : 'places'}, one pass`

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Grey card shown where a photograph is still to come. */
export function placeholderImage(name: string): string {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1125"><rect width="900" height="1125" fill="#ececec"/>'
    + `<text x="450" y="560" text-anchor="middle" font-family="Georgia,serif" font-size="58" fill="#8a8a8a">${esc(name)}</text>`
    + '<text x="450" y="640" text-anchor="middle" font-family="Helvetica,Arial" font-size="22" letter-spacing="6" fill="#b5b5b5">PHOTO COMING SOON</text></svg>'
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}

export function buildHome(d: { outlets: OutletRow[]; categories: CategoryRow[]; products: ProductRow[]; prices: OutletProductRow[] }): HomeData {
  const byId = new Map(d.products.map((p) => [p.id, p]))
  const byOutlet: Record<string, OutletView> = {}
  for (const o of d.outlets) {
    // Only what is on sale at this outlet: a price row that is marked available.
    const price = new Map(d.prices.filter((r) => r.outlet_id === o.id && r.available).map((r) => [r.product_id, r.price]))
    const row = (id: number): SweetRow | null => {
      const p = byId.get(id)
      if (!p) return null
      const focus = SWEET_FOCUS[id] ?? [50, 50, 1.1]
      const base = { id, name: p.name, desc: p.description, kind: p.kind, focus }
      if (p.kind !== 'display' && p.image_path && price.has(id)) return { ...base, img: p.image_path, pr: rp(price.get(id)!), ord: true }
      return { ...base, img: SWEET_HI[id] ?? p.image_path ?? placeholderImage(p.name), pr: '', ord: false }
    }
    const rows = (ids: number[]) => ids.map(row).filter((r): r is SweetRow => !!r)

    // The index lists what can be ordered here, one line per category, photographed items first.
    const groups: IndexGroup[] = []
    for (const c of [...d.categories].filter((c) => !c.hidden).sort((a, b) => a.sort - b.sort)) {
      const items = d.products
        .filter((p) => p.category_id === c.id && p.kind !== 'display' && !p.archived && price.has(p.id))
        .sort((a, b) => Number(!!b.image_path) - Number(!!a.image_path) || a.id - b.id)
        .map((p) => ({ id: p.id, name: p.name, price: rp(price.get(p.id)!), img: p.image_path, kind: p.kind }))
      if (items.length) groups.push({ name: c.name, items })
    }
    byOutlet[o.id] = {
      tabs: SWEET_TABS.map((t) => ({ key: t.key, label: t.label, rows: rows(t.ids) })),
      signature: rows(SIGNATURE_IDS),
      index: { groups, items: groups.reduce((n, g) => n + g.items.length, 0), categories: groups.length },
    }
  }
  return {
    outlets: d.outlets.map((o) => ({ id: o.id, name: o.short_name, city: o.city })),
    byOutlet,
    photos: {
      perk: PERK_PHOTO_IDS.map((id) => byId.get(id)?.image_path).filter((s): s is string => !!s),
      invite: byId.get(INVITE_PHOTO_ID)?.image_path ?? null,
    },
  }
}

/** Where a product opens: drinks open their panel on the menu, other items have a page of their own. */
export function itemHref(outlet: string, p: { id: number; kind: Kind }): string {
  return p.kind === 'drink' ? `/menu/${outlet}?drink=${p.id}` : `/menu/${outlet}/${p.id}`
}
