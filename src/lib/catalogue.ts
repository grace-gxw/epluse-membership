import 'server-only'
import { fileMode, fileOutletProducts, fileOutlets, fileProducts, fileSettings } from './file-data'
import { drinkGroups, type DrinkProfile, type OptionGroup } from './options'
import type { CatalogueItem } from './pricing'
import { OptionGroupsSchema } from './schemas'
import type { Hours } from './slots'
import { supabaseServer } from './supabase/server'

export type Settings = { earnRate: number; pointsDivisor: number; serviceFee: number; tiers: [string, number][]; stampGoal: number }
export type OutletCatalogue = { outlet: { id: string; name: string } & Hours; items: Map<number, CatalogueItem>; groups: Map<number, OptionGroup[]>; settings: Settings }

type Row = { price: number; available: boolean; ingredient_cost: number | null
  product: { id: number; name: string; kind: string; archived: boolean; drink_profile: DrinkProfile | null; option_groups: unknown } }
type Campaign = { outlet_id: string | null; product_id: number; value: number; starts_at: string | null; ends_at: string | null }

function loadFromFile(outlet: string): OutletCatalogue {
  const od = fileOutlets().find((o) => o.id === outlet)
  if (!od) throw new Error('unknown outlet')
  const byId = new Map(fileProducts().map((p) => [p.id, p]))
  const rows: Row[] = fileOutletProducts(outlet).map((r) => ({ price: r.price, available: r.available, ingredient_cost: r.ingredient_cost, product: byId.get(r.product_id)! }))
  const sd = fileSettings()
  return {
    outlet: { id: od.id, name: od.name, openTime: od.open_time, closeTime: od.close_time, slotMinutes: od.slot_minutes, leadMinutes: od.lead_minutes },
    ...buildMaps(rows, new Map()),
    settings: { earnRate: sd.earn_rate, pointsDivisor: sd.points_divisor, serviceFee: sd.service_fee, tiers: sd.tiers, stampGoal: sd.stamp_goal },
  }
}

function buildMaps(rows: Row[], discount: Map<number, number>) {
  const oat = rows.find((r) => r.product.name === 'Oat Milk (Additional)')?.price ?? 0
  const items = new Map<number, CatalogueItem>()
  const groups = new Map<number, OptionGroup[]>()
  for (const r of rows) {
    const id = r.product.id
    items.set(id, { id, name: r.product.name, price: r.price, available: r.available, archived: r.product.archived,
      orderable: r.product.kind !== 'display', ingredientCost: r.ingredient_cost, memberDiscount: discount.get(id) ?? 0 })
    const drink = r.product.kind === 'drink' && r.product.drink_profile ? drinkGroups(r.product.drink_profile, oat) : []
    const names = new Set(drink.map((g) => g.name))
    const staff = OptionGroupsSchema.safeParse(r.product.option_groups ?? [])
    groups.set(id, [...drink, ...(staff.success ? staff.data.filter((g) => !names.has(g.name)) : [])])
  }
  return { items, groups }
}

export async function loadOutletCatalogue(outlet: string, isMember: boolean): Promise<OutletCatalogue> {
  if (fileMode) return loadFromFile(outlet)
  const sb = await supabaseServer()
  const [o, p, s, c] = await Promise.all([
    sb.from('outlets').select('id, name, open_time, close_time, slot_minutes, lead_minutes').eq('id', outlet).single(),
    sb.from('outlet_products').select('price, available, ingredient_cost, product:products(id, name, kind, archived, drink_profile, option_groups)').eq('outlet_id', outlet),
    sb.from('settings').select('earn_rate, points_divisor, service_fee, tiers, stamp_goal').single(),
    sb.from('campaigns').select('outlet_id, product_id, value, starts_at, ends_at').eq('type', 'member_price').eq('active', true),
  ])
  for (const r of [o, p, s, c]) if (r.error) throw new Error(r.error.message)

  const now = Date.now()
  const discount = new Map<number, number>()
  if (isMember) {
    for (const k of (c.data ?? []) as Campaign[]) {
      if (k.outlet_id !== null && k.outlet_id !== outlet) continue
      if (k.starts_at && Date.parse(k.starts_at) > now) continue
      if (k.ends_at && Date.parse(k.ends_at) < now) continue
      discount.set(k.product_id, Math.max(discount.get(k.product_id) ?? 0, k.value))
    }
  }

  const rows = (p.data ?? []) as unknown as Row[]
  const { items, groups } = buildMaps(rows, discount)

  const od = o.data!, sd = s.data!
  return {
    outlet: { id: od.id, name: od.name, openTime: od.open_time, closeTime: od.close_time, slotMinutes: od.slot_minutes, leadMinutes: od.lead_minutes },
    items, groups,
    settings: { earnRate: sd.earn_rate, pointsDivisor: sd.points_divisor, serviceFee: sd.service_fee, tiers: sd.tiers, stampGoal: sd.stamp_goal },
  }
}
