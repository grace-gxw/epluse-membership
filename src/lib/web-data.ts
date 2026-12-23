import 'server-only'
import type { CategoryRow, OutletProductRow, OutletRow, ProductRow } from './file-data'
import { rp } from './money'
import { loadBanners, loadCategories, loadOutletPrices, loadOutlets, loadProducts, loadSiteSettings, type Banner } from './site-data'

// Everything the landing page shows. Which cups and plates get a large photo is chosen here; their names, texts, prices and photos come from the catalogue.
const CUPS = [2101, 2102, 2103, 2104]
const PLATES = [2055, 2053, 2048]
const OAT_MILK = 2027 // an extra for other drinks, so not a line on the menu (the same number as in catalogue.ts)

const photo = (src: string, w: number, h: number, alt: string) => ({ src, w, h, alt })
export const PHOTOS = {
  pour: photo('/assets/img/71e816d23343.webp', 913, 1600, 'Espresso being poured over milk and ice'),
  toast: photo('/assets/img/67f9d8c07a1a.webp', 960, 1200, 'Honey toast with ice cream and strawberries'),
  case: photo('/assets/img/b4b532ffd8e9.webp', 1400, 1025, 'The E+E cake case with red velvet, tiramisu domes, croissants and a tart'),
  gmp: photo('/assets/img/c677e98e5fd6.webp', 1400, 1016, 'The E+E storefront at Gajah Mada Plaza'),
  trisakti: photo('/assets/img/fb3678a2b9c2.webp', 1080, 1170, 'E+E at Usakti Foodhall, Trisakti, at dusk'),
  inside: photo('/assets/img/42af753a0b72.webp', 960, 1280, 'Long timber tables under glass lamps at E+E'),
  cardFront: photo('/assets/card/front.webp', 1200, 750, 'The front of the E+E stamp card: a luwak stamps a card at the counter'),
  cardBack: photo('/assets/card/back.webp', 1200, 750, 'The back of the card: ten hand-drawn cups, one for each stamp'),
  cardStamps: photo('/assets/card/stamps.webp', 1200, 750, ''),
  appMenu: photo('/assets/web/app-menu.webp', 780, 1688, 'The app’s menu, with drinks, prices and the wait at the outlet'),
  appOrder: photo('/assets/web/app-order.webp', 780, 1688, 'An order that is ready to collect, with its pickup number'),
  share: photo('/assets/web/share.jpg', 1200, 630, 'Espresso poured over milk and ice, next to honey toast with ice cream and strawberries'),
}

export type MenuGroup = { id: number; name: string; items: { id: number; name: string; /** In thousands; null for what is only shown in the case. */ price: string | null }[] }
export type Pictured = { id: number; name: string; text: string | null; image: string; price: string }
export type Offer = { id: number; title: string; image: string; dates: string; covers: string; href: string }
export type WebData = { menu: MenuGroup[]; /** Some price depends on the outlet. */ varies: boolean; cups: Pictured[]; plates: Pictured[]; offers: Offer[]; season: { title: string; dates: string } | null }

type Rows = { outlets: OutletRow[]; categories: CategoryRow[]; products: ProductRow[]; prices: OutletProductRow[]; banners: Banner[] }

export function buildWeb({ outlets, categories, products, prices, banners }: Rows): WebData {
  // Lowest and highest price over the outlets that have the item now.
  const range = new Map<number, [number, number]>()
  for (const { product_id: id, price, available } of prices) if (available) { const [low, high] = range.get(id) ?? [price, price]; range.set(id, [Math.min(low, price), Math.max(high, price)]) }
  const span = (id: number, one: (n: number) => string, dash: string) => { const [low, high] = range.get(id)!; return low === high ? one(low) : one(low) + dash + one(high) }

  const menu = categories.filter((c) => !c.hidden).sort((a, b) => a.sort - b.sort).map((c) => ({ id: c.id, name: c.name,
    items: products.filter((p) => p.category_id === c.id && !p.archived && p.id !== OAT_MILK && (p.kind === 'display' || range.has(p.id))).sort((a, b) => a.id - b.id)
      .map((p) => ({ id: p.id, name: p.name, price: p.kind === 'display' ? null : span(p.id, (n) => String(n / 1000), '–') })) })).filter((g) => g.items.length)
  const priced = new Map(menu.flatMap((g) => g.items.filter((i) => i.price).map((i) => [i.id, { name: i.name, group: g.id }])))

  const pictured = (ids: number[]): Pictured[] => ids.flatMap((id) => {
    const p = priced.has(id) && products.find((p) => p.id === id)
    return p && p.image_path ? [{ id, name: p.name, text: p.description?.split(/(?<=\.)\s/)[0] ?? null, image: p.image_path, price: 'Rp ' + span(id, (n) => rp(n).slice(2), ' – ') }] : []
  })

  const running = banners.flatMap((b) => {
    const items = b.productIds.flatMap((id) => priced.get(id) ?? []), at = outlets.find((o) => o.id === b.outlet)
    if ((b.productIds.length && !items.length) || (b.outlet && !at)) return [] // nobody can use it now
    const names = items.map((i) => i.name), more = names.length - 4, groups = new Set(items.map((i) => i.group))
    const covers = !names.length ? 'All food & drinks' : more > 1 ? `${names.slice(0, 4).join(', ')} and ${more} more` : names.join(', ')
    return [{ from: b.from, to: b.to, offer: { id: b.id, title: b.title, image: b.image, dates: dateRange(b.from, b.to), covers: at ? `${covers}, at ${at.short_name} only` : covers, href: groups.size === 1 ? `#menu-${[...groups][0]}` : '#menu' } }]
  })
  const from = running.map((r) => r.from).sort()[0], to = running.map((r) => r.to).sort().at(-1)
  const festive = running.some((r) => [r.from, r.to].some((d) => [`${d.slice(0, 4)}-12-25`, `${d.slice(0, 4)}-01-01`].some((h) => r.from <= h && h <= r.to)))

  return { menu, varies: [...priced.keys()].some((id) => range.get(id)![0] !== range.get(id)![1]), cups: pictured(CUPS), plates: pictured(PLATES),
    offers: running.map((r) => r.offer), season: from && to ? { title: festive ? 'Holiday offers' : 'Offers', dates: days(from, to, ' to ') } : null }
}

/** The landing page's data at this moment: offers start and stop by themselves. */
export async function loadWeb(now = new Date()) {
  const [outlets, categories, products, banners, settings] = await Promise.all([loadOutlets(), loadCategories(), loadProducts(), loadBanners('web', now), loadSiteSettings()])
  const prices = (await Promise.all(outlets.map((o) => loadOutletPrices(o.id)))).flat()
  return { outlets, settings, ...buildWeb({ outlets, categories, products, prices, banners }) }
}

// ---- words ----

const day = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(new Date(d))
/** Two dates such as `2026-12-23`; the month is written once when it is the same. */
function days(from: string, to: string, dash: string): string {
  const start = day(from, { month: 'long', day: 'numeric' })
  return from === to ? start : start + dash + day(to, from.slice(0, 7) === to.slice(0, 7) ? { day: 'numeric' } : { month: 'long', day: 'numeric' })
}
/** December 23 – 31, 2026. Across New Year the months say enough. */
export const dateRange = (from: string, to: string): string => days(from, to, ' – ') + (from.slice(0, 4) === to.slice(0, 4) ? ', ' + from.slice(0, 4) : '')

const COUNTS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const NTHS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth']
export const count = (n: number): string => COUNTS[n] ?? String(n)
export const nth = (n: number): string => (NTHS[n] ? 'the ' + NTHS[n] : 'number ' + n)
export const capital = (s: string): string => s[0].toUpperCase() + s.slice(1)
export const cityList = (outlets: { city: string }[]): string => new Intl.ListFormat('en-GB').format(new Set(outlets.map((o) => o.city)))
export const hours = (o: Pick<OutletRow, 'open_time' | 'close_time'>): string | null => (o.open_time && o.close_time ? `Open ${o.open_time.slice(0, 5)} to ${o.close_time.slice(0, 5)}` : null)
