import 'server-only'
import {
  fileCategories, fileMode, fileOutletProducts, fileOutlets, fileProducts, filePromos, fileSettings,
  type CategoryRow, type OutletProductRow, type OutletRow, type ProductRow,
} from './file-data'
import { mergePairs } from './menu'
import type { PromoRow } from './promos'
import { jakartaDate } from './slots'
import { supabaseServer } from './supabase/server'

// One place that decides where public page data comes from: the seed files in file mode, Supabase otherwise.
// Column names are the same in both, so pages never branch on the mode themselves.

export type SiteSettings = {
  earnRate: number; pointsDivisor: number; tiers: [string, number][]; stampGoal: number
  welcomePoints: number; birthdayPoints: number; expiryMonths: number
}

function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data ?? ([] as unknown as T)
}

function one<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error || !r.data) throw new Error(r.error?.message ?? 'row not found')
  return r.data
}

export async function loadOutlets(): Promise<OutletRow[]> {
  if (fileMode) return fileOutlets()
  const sb = await supabaseServer()
  return ok(await sb.from('outlets').select('id, name, short_name, city, sort, open_time, close_time, slot_minutes, lead_minutes').eq('active', true).order('sort'))
}

export async function loadCategories(): Promise<CategoryRow[]> {
  if (fileMode) return fileCategories()
  const sb = await supabaseServer()
  return ok(await sb.from('categories').select('id, name, sort, hidden').order('sort'))
}

/** Every product that is not archived, display-only items (cakes, pastries) included. */
export async function loadProducts(): Promise<ProductRow[]> {
  if (fileMode) return fileProducts()
  const sb = await supabaseServer()
  return ok(await sb.from('products')
    .select('id, name, category_id, kind, description, image_path, drink_profile, option_groups, pair_product_id, archived')
    .eq('archived', false).order('id')) as unknown as ProductRow[]
}

/** Price and availability per orderable product at one outlet. */
export async function loadOutletPrices(outlet: string): Promise<OutletProductRow[]> {
  if (fileMode) return fileOutletProducts(outlet)
  const sb = await supabaseServer()
  return ok(await sb.from('outlet_products').select('outlet_id, product_id, price, available').eq('outlet_id', outlet)) as unknown as OutletProductRow[]
}

/** Promos that run now or start later. For prices, narrow them down with runningPromos. */
export async function loadPromoRows(): Promise<PromoRow[]> {
  if (fileMode) return filePromos()
  const sb = await supabaseServer()
  return ok(await sb.from('promos')
    .select('id, name, title, type, value, buy_qty, get_qty, product_ids, outlet_id, starts_on, ends_on, active, banner_path, show_in_app, show_on_web').eq('active', true).order('starts_on').order('id')) as PromoRow[]
}

export type Banner = { id: number; title: string; image: string; from: string; to: string; productIds: number[]; outlet: string | null }

/** Banners for the app or the website, the ones running now first. A promo without a picture has no banner. */
export async function loadBanners(where: 'app' | 'web', now = new Date()): Promise<Banner[]> {
  const today = jakartaDate(now)
  return (await loadPromoRows())
    .filter((p) => p.active && p.ends_on >= today && p.banner_path && (where === 'app' ? p.show_in_app : p.show_on_web))
    .sort((a, b) => (a.starts_on > today ? a.starts_on : '').localeCompare(b.starts_on > today ? b.starts_on : '') || a.id - b.id)
    .map((p) => ({ id: p.id, title: p.title || p.name, image: p.banner_path!, from: p.starts_on, to: p.ends_on, productIds: p.product_ids, outlet: p.outlet_id }))
}

/** Drinks waiting to be made at an outlet, for the "how long" line. Null when it is not known. */
export async function loadQueue(outlet: string): Promise<number | null> {
  if (fileMode) return null
  const sb = await supabaseServer()
  const { data, error } = await sb.rpc('outlet_queue', { p_outlet: outlet })
  return error ? null : data
}

export async function loadSiteSettings(): Promise<SiteSettings> {
  if (fileMode) {
    const s = fileSettings()
    return { earnRate: s.earn_rate, pointsDivisor: s.points_divisor, tiers: s.tiers, stampGoal: s.stamp_goal, welcomePoints: 50, birthdayPoints: 50, expiryMonths: 6 }
  }
  const sb = await supabaseServer()
  const s = one<{ earn_rate: number; points_divisor: number; tiers: [string, number][]; stamp_goal: number; welcome_points: number; birthday_points: number; points_expiry_months: number }>(await sb.from('settings').select('earn_rate, points_divisor, tiers, stamp_goal, welcome_points, birthday_points, points_expiry_months').single())
  return { earnRate: s.earn_rate, pointsDivisor: s.points_divisor, tiers: s.tiers, stampGoal: s.stamp_goal, welcomePoints: s.welcome_points, birthdayPoints: s.birthday_points, expiryMonths: s.points_expiry_months }
}

/** Products that go with this one at this outlet: the manual pair first, then what others ordered with it. Orders do not exist in file mode. */
export async function loadPairs(outlet: string, productId: number): Promise<number[]> {
  const manual = (await loadProducts()).find((p) => p.id === productId)?.pair_product_id ?? null
  const onSale = new Set((await loadOutletPrices(outlet)).filter((r) => r.available).map((r) => r.product_id))
  if (fileMode) return mergePairs(productId, manual, [], onSale)
  const sb = await supabaseServer()
  const { data, error } = await sb.rpc('product_pairs', { p_outlet: outlet, p_product: productId })
  // Pairs are a suggestion: if the ranking fails the page still shows the manual pair.
  return mergePairs(productId, manual, error ? [] : ((data ?? []) as number[]), onSale)
}

/** Points, lifetime points and stamps of a member. All zero when the balance cannot be read. */
export async function loadBalance(userId: string): Promise<{ balance: number; lifetime: number; stamps: number }> {
  const none = { balance: 0, lifetime: 0, stamps: 0 }
  if (fileMode) return none
  try {
    const sb = await supabaseServer()
    const { data, error } = await sb.rpc('member_balance', { p_member: userId })
    const r = Array.isArray(data) ? data[0] : data
    return error || !r ? none : { balance: r.balance ?? 0, lifetime: r.lifetime ?? 0, stamps: r.stamps ?? 0 }
  } catch { return none }
}
