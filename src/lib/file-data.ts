import 'server-only'
import cat from '../../supabase/seed/catalogue.json'
import { categoryIds } from '../../scripts/build-seed.mjs'
import type { DrinkProfile, OptionGroup } from './options'
import type { PromoRow } from './promos'

// File mode: no Supabase URL configured, so the frontend reads the seed catalogue directly.
export const fileMode = !process.env.NEXT_PUBLIC_SUPABASE_URL

export type OutletRow = { id: string; name: string; short_name: string; city: string; sort: number; open_time: string | null; close_time: string | null; slot_minutes: number; lead_minutes: number }
export type CategoryRow = { id: number; name: string; sort: number; hidden: boolean }
export type ProductRow = { id: number; name: string; category_id: number; kind: 'drink' | 'food' | 'display'; description: string | null; image_path: string | null; drink_profile: DrinkProfile | null; option_groups: OptionGroup[]; pair_product_id: number | null; archived: boolean }
export type OutletProductRow = { outlet_id: string; product_id: number; price: number; available: boolean; ingredient_cost: number | null }

type SeedProduct = { id: number; name: string; category: string; kind: ProductRow['kind']; price: number; image: string | null; description: string | null; drink: DrinkProfile | null; options: OptionGroup[]; pair: number | null }
const products = cat.products as unknown as SeedProduct[]

export function fileOutlets(): OutletRow[] {
  return [...cat.outlets].sort((a, b) => a.sort - b.sort).map((o) => ({
    id: o.id, name: o.name, short_name: o.short, city: o.city, sort: o.sort,
    open_time: null, close_time: null, slot_minutes: 15, lead_minutes: 20,
  }))
}

export function fileCategories(): CategoryRow[] {
  const ids = categoryIds(cat)
  return cat.categories.map((k) => ({ id: ids.get(k.name)!, name: k.name, sort: k.sort, hidden: k.hidden }))
}

export function fileProducts(): ProductRow[] {
  const ids = categoryIds(cat)
  return products.map((p) => ({
    id: p.id, name: p.name, category_id: ids.get(p.category)!, kind: p.kind, description: p.description,
    image_path: p.image, drink_profile: p.drink, option_groups: p.options, pair_product_id: p.pair, archived: false,
  }))
}

export function fileOutletProducts(outlet: string): OutletProductRow[] {
  if (!cat.outlets.some((o) => o.id === outlet)) return []
  return products.filter((p) => p.kind !== 'display')
    .map((p) => ({ outlet_id: outlet, product_id: p.id, price: p.price, available: true, ingredient_cost: null }))
}

export function filePromos(): PromoRow[] {
  return (cat.promos as unknown as { id: number; name: string; title: string | null; type: PromoRow['type']; value: number | null; buy: number | null; get: number | null; products: number[]; from: string; to: string; banner: string | null }[])
    .map((p) => ({ id: p.id, name: p.name, title: p.title, type: p.type, value: p.value, buy_qty: p.buy, get_qty: p.get, product_ids: p.products, outlet_id: null,
      starts_on: p.from, ends_on: p.to, active: true, banner_path: p.banner, show_in_app: true, show_on_web: true }))
}

export function fileSettings() {
  return { earn_rate: 10000, points_divisor: 300, service_fee: 0,
    tiers: [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]] as [string, number][], stamp_goal: 10 }
}
