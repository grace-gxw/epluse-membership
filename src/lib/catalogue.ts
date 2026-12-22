import 'server-only'
import { fileMode, fileOutletProducts, fileOutlets, fileProducts, fileSettings } from './file-data'
import { drinkGroups, type DrinkProfile, type OptionGroup } from './options'
import type { CatalogueItem } from './pricing'
import { runningPromos, type Promo } from './promos'
import { OptionGroupsSchema } from './schemas'
import { loadPromoRows } from './site-data'
import type { Hours } from './slots'
import { supabaseServer } from './supabase/server'

export type Settings = { earnRate: number; pointsDivisor: number; serviceFee: number; tiers: [string, number][]; stampGoal: number }
export type OutletCatalogue = { outlet: { id: string; name: string } & Hours; items: Map<number, CatalogueItem>; groups: Map<number, OptionGroup[]>; settings: Settings
  /** Offers on the whole bag that run here today. */
  promos: Promo[] }

type Row = { price: number; available: boolean; ingredient_cost: number | null
  product: { id: number; name: string; kind: string; archived: boolean; drink_profile: DrinkProfile | null; option_groups: unknown } }

function loadFromFile(outlet: string, offers: Offers): OutletCatalogue {
  const od = fileOutlets().find((o) => o.id === outlet)
  if (!od) throw new Error('unknown outlet')
  const byId = new Map(fileProducts().map((p) => [p.id, p]))
  const rows: Row[] = fileOutletProducts(outlet).map((r) => ({ price: r.price, available: r.available, ingredient_cost: r.ingredient_cost, product: byId.get(r.product_id)! }))
  const sd = fileSettings()
  return {
    outlet: { id: od.id, name: od.name, openTime: od.open_time, closeTime: od.close_time, slotMinutes: od.slot_minutes, leadMinutes: od.lead_minutes },
    ...buildMaps(rows, offers.memberDiscount), promos: offers.promos,
    settings: { earnRate: sd.earn_rate, pointsDivisor: sd.points_divisor, serviceFee: sd.service_fee, tiers: sd.tiers, stampGoal: sd.stamp_goal },
  }
}

type Offers = ReturnType<typeof runningPromos>

/** The item behind the oat milk choice of every drink: its price is the extra charge. By number, because management can rename it. */
const OAT_MILK = 2027

function buildMaps(rows: Row[], discount: Map<number, number>) {
  const oat = rows.find((r) => r.product.id === OAT_MILK && r.available && !r.product.archived)
  const milks = (g: OptionGroup): OptionGroup => (g.name === 'Milk' && !oat ? { ...g, choices: g.choices.filter((c) => c.name !== 'Oat Milk') } : g)
  const items = new Map<number, CatalogueItem>()
  const groups = new Map<number, OptionGroup[]>()
  for (const r of rows) {
    const id = r.product.id
    items.set(id, { id, name: r.product.name, price: r.price, available: r.available, archived: r.product.archived,
      orderable: r.product.kind !== 'display', ingredientCost: r.ingredient_cost, memberDiscount: discount.get(id) ?? 0 })
    const drink = r.product.kind === 'drink' && r.product.drink_profile ? drinkGroups(r.product.drink_profile, oat?.price ?? 0).map(milks) : []
    const names = new Set(drink.map((g) => g.name))
    const staff = OptionGroupsSchema.safeParse(r.product.option_groups ?? [])
    groups.set(id, [...drink, ...(staff.success ? staff.data.filter((g) => !names.has(g.name)) : [])])
  }
  return { items, groups }
}

export async function loadOutletCatalogue(outlet: string, isMember: boolean): Promise<OutletCatalogue> {
  const load = async () => {
    const offers = runningPromos(await loadPromoRows(), outlet, new Date())
    if (!isMember) offers.memberDiscount.clear()
    return offers
  }
  if (fileMode) return loadFromFile(outlet, await load())
  const sb = await supabaseServer()
  const [offers, o, p, s] = await Promise.all([
    load(),
    sb.from('outlets').select('id, name, open_time, close_time, slot_minutes, lead_minutes').eq('id', outlet).eq('active', true).single(),
    sb.from('outlet_products').select('price, available, ingredient_cost, product:products(id, name, kind, archived, drink_profile, option_groups)').eq('outlet_id', outlet),
    sb.from('settings').select('earn_rate, points_divisor, service_fee, tiers, stamp_goal').single(),
  ])
  for (const r of [o, p, s]) if (r.error) throw new Error(r.error.message)

  const { items, groups } = buildMaps((p.data ?? []) as unknown as Row[], offers.memberDiscount)

  const od = o.data!, sd = s.data!
  return {
    outlet: { id: od.id, name: od.name, openTime: od.open_time, closeTime: od.close_time, slotMinutes: od.slot_minutes, leadMinutes: od.lead_minutes },
    items, groups, promos: offers.promos,
    settings: { earnRate: sd.earn_rate, pointsDivisor: sd.points_divisor, serviceFee: sd.service_fee, tiers: sd.tiers as [string, number][], stampGoal: sd.stamp_goal },
  }
}
