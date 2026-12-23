import 'server-only'
import { cache } from 'react'
import { requireStaff } from './auth'
import { loadBalances } from './member-data'
import { ORDER_COLUMNS, toOrder, type Order, type OrderRow } from './orders'
import type { DrinkProfile, OptionGroup } from './options'
import { pointsPrice } from './pricing'
import type { PromoRow } from './promos'
import { jakartaDate } from './slots'
import { supabaseAdmin } from './supabase/admin'
import type { SettingsValues } from './schemas'

// What the staff and management pages show. Every function checks the account itself, then reads with the server's rights.

const ok = <T>(r: { data: T | null; error: { message: string } | null }): T => { if (r.error || r.data === null) throw new Error(r.error?.message ?? 'no data'); return r.data }

// ---- orders ----

const OFFICE_ORDER = `${ORDER_COLUMNS}, pickup_phone` as const
export type OfficeOrder = Order & { pickupPhone: string }
const toOffice = (r: OrderRow & { pickup_phone: string }): OfficeOrder => ({ ...toOrder(r), pickupPhone: r.pickup_phone })
const OPEN = ['received', 'confirmed', 'preparing', 'ready']

/** The live board of one outlet: open orders, oldest first, and what is sold out there. */
export async function loadBoard(outlet: string): Promise<{ orders: OfficeOrder[]; soldOut: { id: number; name: string }[] }> {
  await requireStaff({ outlet })
  const [orders, stock] = await Promise.all([
    supabaseAdmin.from('orders').select(OFFICE_ORDER).eq('outlet_id', outlet).in('status', OPEN).order('created_at'), stockOf(outlet)])
  return { orders: ok(orders).map(toOffice), soldOut: stock.filter((s) => !s.available).map(({ id, name }) => ({ id, name })) }
}

/** The new orders at this outlet, for the message when one comes in while the board is not open. */
export async function loadNew(outlet: string): Promise<{ id: string; ref: string; name: string }[]> {
  await requireStaff({ outlet })
  return ok(await supabaseAdmin.from('orders').select('id, ref, name:pickup_name').eq('outlet_id', outlet).eq('status', 'received').order('created_at').limit(1000))
}

/** Finished, cancelled and refunded orders of the last seven days, newest first. */
export async function loadOutletHistory(outlet: string): Promise<OfficeOrder[]> {
  await requireStaff({ outlet })
  return ok(await supabaseAdmin.from('orders').select(OFFICE_ORDER).eq('outlet_id', outlet).in('status', ['completed', 'cancelled', 'refunded'])
    .gte('created_at', new Date(Date.now() - 7 * 86400_000).toISOString()).order('created_at', { ascending: false }).limit(500)).map(toOffice)
}

export type Stock = { id: number; name: string; category: string; image: string | null; available: boolean }
async function stockOf(outlet: string): Promise<Stock[]> {
  const rows = ok(await supabaseAdmin.from('outlet_products').select('available, product:products(id, name, image_path, archived, kind, category:categories(name, sort))').eq('outlet_id', outlet))
  return rows.filter((r) => !r.product.archived && r.product.kind !== 'display')
    .sort((a, b) => a.product.category.sort - b.product.category.sort || a.product.name.localeCompare(b.product.name))
    .map((r) => ({ id: r.product.id, name: r.product.name, category: r.product.category.name, image: r.product.image_path, available: r.available }))
}
/** For "mark as sold out": names and availability, no prices. */
export async function loadStock(outlet: string): Promise<Stock[]> { await requireStaff({ outlet }); return stockOf(outlet) }

export type OrderFilter = 'all' | 'open' | 'completed' | 'refund_due'
/** `midtransId`: what the Midtrans dashboard calls the order. Without it nobody finds the payment to give back. */
export type ManagedOrder = OfficeOrder & { midtransId: string | null }
/** Management: orders of every outlet, newest first. `before` is the createdAt of the last one already shown. */
export async function loadAllOrders(f: { outlet: string | null; show: OrderFilter; before?: string; size?: number }): Promise<{ orders: ManagedOrder[]; refundDue: number }> {
  await requireStaff({ admin: true })
  let q = supabaseAdmin.from('orders').select(`${OFFICE_ORDER}, pay:payments(id)`)
  if (f.outlet) q = q.eq('outlet_id', f.outlet)
  if (f.show === 'open') q = q.in('status', OPEN)
  if (f.show === 'completed') q = q.eq('status', 'completed')
  if (f.show === 'refund_due') q = q.eq('status', 'cancelled').eq('payment_status', 'paid')
  if (f.before) q = q.lt('created_at', f.before)
  let owed = supabaseAdmin.from('orders').select('id').eq('status', 'cancelled').eq('payment_status', 'paid')
  if (f.outlet) owed = owed.eq('outlet_id', f.outlet)
  const [orders, due] = await Promise.all([
    q.order('created_at', { ascending: false }).limit(f.size ?? 50),
    owed.limit(1000)])
  return { orders: ok(orders).map((r) => ({ ...toOffice(r), midtransId: r.pay?.id ?? null })), refundDue: ok(due).length }
}

/** What waits: new orders at this outlet, or without an outlet (management) the refunds that are due. */
export const loadWaiting = cache(async (outlet: string | null): Promise<number> => { // asked for by the menu and by the title of the tab
  await requireStaff(outlet ? { outlet } : { admin: true })
  const q = supabaseAdmin.from('orders').select('id')
  return ok(await (outlet ? q.eq('outlet_id', outlet).eq('status', 'received') : q.eq('status', 'cancelled').eq('payment_status', 'paid')).limit(1000)).length
})

// ---- stamp desk ----

/** One line of the history. A receipt gives points and stamps at once. */
export type DeskEntry = { at: string; kind: string; points: number; stamps: number; outlet: string | null; receiptNo: string | null }
/** A member as the counter sees them. Call only after the staff check. */
export async function deskMember(by: { code: string } | { phone: string }) {
  const q = supabaseAdmin.from('members').select('user_id, code, name, phone')
  const m = ok(await ('code' in by ? q.eq('code', by.code) : q.eq('phone', by.phone)).limit(1))[0]
  if (!m) return null
  const [b, points, stamps] = await Promise.all([
    loadBalances(supabaseAdmin, m.user_id),
    supabaseAdmin.from('points_ledger').select('created_at, kind, points, receipt_no, outlet:outlets(name)').eq('member_id', m.user_id).order('id', { ascending: false }).limit(10),
    supabaseAdmin.from('stamp_events').select('created_at, kind, qty, receipt_no, outlet:outlets(name)').eq('member_id', m.user_id).order('id', { ascending: false }).limit(10)])
  const history: DeskEntry[] = ok(points).map((l) => ({ at: l.created_at, kind: l.kind, points: l.points, stamps: 0, outlet: l.outlet?.name ?? null, receiptNo: l.receipt_no }))
  for (const e of ok(stamps)) {
    const same = e.receipt_no && history.find((h) => h.receiptNo === e.receipt_no && h.outlet === e.outlet.name)
    if (same) same.stamps = e.qty
    else history.push({ at: e.created_at, kind: e.kind, points: 0, stamps: e.kind === 'redeem' ? -e.qty : e.qty, outlet: e.outlet.name, receiptNo: e.receipt_no })
  }
  return { id: m.user_id, code: m.code, name: m.name, phone: m.phone, ...b.points, tier: b.tier.name, history: history.sort((x, y) => y.at.localeCompare(x.at)).slice(0, 10) }
}

/** What a member wants for their points. `price`: what the item normally costs. */
export type DeskRequest = { id: string; item: string; image: string | null; price: number | null; points: number; outlet: { id: string; name: string }; status: string; expired: boolean; soldOut: boolean }
/** The request in a member's QR code, or without a code the one that is still open. Call only after the staff check. */
export async function deskRequest(memberId: string, id?: string): Promise<DeskRequest | null> {
  const dayAgo = new Date(Date.now() - 86400_000).toISOString() // as in confirm_counter_redemption
  const q = supabaseAdmin.from('counter_redemptions').select('id, points, status, requested_at, product:products(id, name, image_path, archived), outlet:outlets(id, name)').eq('member_id', memberId)
  const r = ok(await (id ? q.eq('id', id) : q.eq('status', 'requested').gt('requested_at', dayAgo)).order('requested_at', { ascending: false }).limit(1))[0]
  if (!r) return null
  const here = ok(await supabaseAdmin.from('outlet_products').select('price, available').eq('product_id', r.product.id).eq('outlet_id', r.outlet.id).limit(1))[0]
  return { id: r.id, item: r.product.name, image: r.product.image_path, price: here?.price ?? null, points: r.points, outlet: r.outlet, status: r.status,
    expired: Date.parse(r.requested_at) < Date.parse(dayAgo), soldOut: r.product.archived || !here?.available }
}

export type DeskRules = { earnRate: number; maxDrinks: number }
/** What the counter needs to say beforehand what a receipt is worth. */
export async function loadDeskRules(): Promise<DeskRules> {
  await requireStaff()
  const [r] = await Promise.all([supabaseAdmin.from('settings').select('earn_rate, stamp_max_per_receipt').single()]), s = ok(r)
  return { earnRate: s.earn_rate, maxDrinks: s.stamp_max_per_receipt }
}

// ---- catalogue ----

export type CatalogueItem = {
  id: number; name: string; categoryId: number; kind: 'drink' | 'food' | 'display'; description: string | null; image: string | null; photoChecked: boolean; sku: string | null; prepMinutes: number | null
  drinkProfile: DrinkProfile | null; options: OptionGroup[]; pairId: number | null; archived: boolean; price: number | null; available: boolean; cost: number | null; points: number | null
}
export type CatalogueData = { products: CatalogueItem[]; categories: { id: number; name: string; hidden: boolean; items: number }[]; divisor: number }
/** Management: every item, archived ones included, with its price, stock and ingredient cost at one outlet. */
export async function loadCatalogue(outlet: string): Promise<CatalogueData> {
  await requireStaff({ admin: true })
  const [products, here, categories, s] = await Promise.all([
    supabaseAdmin.from('products').select('id, name, category_id, kind, description, image_path, photo_checked, sku, prep_minutes, drink_profile, option_groups, pair_product_id, archived').order('id'),
    supabaseAdmin.from('outlet_products').select('product_id, price, available, ingredient_cost').eq('outlet_id', outlet),
    supabaseAdmin.from('categories').select('id, name, hidden').order('sort').order('id'),
    supabaseAdmin.from('settings').select('points_divisor').single()])
  const at = new Map(ok(here).map((r) => [r.product_id, r])), divisor = ok(s).points_divisor
  const list = ok(products).map((p): CatalogueItem => {
    const r = at.get(p.id), cost = r?.ingredient_cost || null
    return { id: p.id, name: p.name, categoryId: p.category_id, kind: p.kind as CatalogueItem['kind'], description: p.description, image: p.image_path, photoChecked: p.photo_checked, sku: p.sku, prepMinutes: p.prep_minutes,
      drinkProfile: p.drink_profile as DrinkProfile | null, options: p.option_groups as OptionGroup[], pairId: p.pair_product_id, archived: p.archived, price: r?.price ?? null, available: r?.available ?? false, cost, points: pointsPrice(cost, divisor) }
  })
  return { products: list, categories: ok(categories).map((c) => ({ ...c, items: list.filter((p) => p.categoryId === c.id).length })), divisor }
}

/** The price history and sales of one item at one outlet. */
export async function loadProduct(id: number, outlet: string) {
  await requireStaff({ admin: true })
  const [prices, team, sales] = await Promise.all([
    supabaseAdmin.from('price_history').select('old_price, new_price, changed_at, changed_by').eq('product_id', id).eq('outlet_id', outlet).order('changed_at', { ascending: false }).limit(50),
    supabaseAdmin.from('staff').select('user_id, name'), insights(outlet, null)])
  const name = new Map(ok(team).map((t) => [t.user_id, t.name])), sold = sales.products.find((p) => p.id === id)
  return { units: sold?.units ?? 0, revenue: sold?.revenue ?? 0,
    prices: ok(prices).map((h) => ({ at: h.changed_at, from: h.old_price, to: h.new_price, by: name.get(h.changed_by) ?? null })) }
}

// ---- promos and settings ----

export async function loadPromos(): Promise<PromoRow[]> {
  await requireStaff({ admin: true })
  return ok(await supabaseAdmin.from('promos').select('id, name, title, type, value, buy_qty, get_qty, product_ids, outlet_id, starts_on, ends_on, active, banner_path, show_in_app, show_on_web')
    .order('starts_on', { ascending: false }).order('id')) as PromoRow[]
}

export async function loadSettings() {
  await requireStaff({ admin: true })
  const [rules, outlets, team] = await Promise.all([
    supabaseAdmin.from('settings').select('earn_rate, points_divisor, points_expiry_months, welcome_points, birthday_points, service_fee, stamp_goal, stamp_max_per_receipt, receipt_max_amount, tiers').single(),
    supabaseAdmin.from('outlets').select('id, name, open_time, close_time, slot_minutes, lead_minutes').order('sort'),
    supabaseAdmin.from('staff').select('user_id, name, email, role, active, outlets:staff_outlets(outlet_id)').order('created_at')])
  return {
    rules: ok(rules) as unknown as SettingsValues,
    outlets: ok(outlets).map((o) => ({ id: o.id, name: o.name, openTime: o.open_time?.slice(0, 5) ?? null, closeTime: o.close_time?.slice(0, 5) ?? null, slotMinutes: o.slot_minutes, leadMinutes: o.lead_minutes })),
    team: ok(team).map((t) => ({ id: t.user_id, name: t.name, email: t.email, role: t.role as 'admin' | 'staff', active: t.active, outlets: t.outlets.map((x) => x.outlet_id) })),
  }
}

// ---- reports ----

export type Insights = {
  online: { sales: number; orders: number; avg: number; cancelRate: number; open: number }
  daily: { day: string; orders: number; revenue: number }[]
  outlets: { outlet: string; revenue: number; transactions: number }[]
  products: { id: number; name: string; units: number; revenue: number; share: number; frequency: number }[]
  categories: { name: string; revenue: number }[]
  pairs: { a: string; b: string; count: number }[]
  favouritesByTier: { tier: string; products: string[] }[]
  members: { repeatRate: number; tiers: { tier: string; count: number }[] }
  points: { issued: number; redeemed: number }
  promos: { id: number | null; name: string | null; orders: number; discount: number }[]
}
const insights = async (outlet: string | null, from: string | null) =>
  ok(await supabaseAdmin.rpc('insights', { p_outlet: outlet, p_from: from, p_to: null })) as unknown as Insights

export type Range = '7d' | '30d' | 'all'
/** Finished orders of the last 7 or 30 Jakarta days, today included, or of all time. No outlet: all of them together. */
export async function loadInsights(outlet: string | null, range: Range): Promise<Insights> {
  await requireStaff({ admin: true })
  const days = { '7d': 7, '30d': 30, all: 0 }[range]
  return insights(outlet, days ? jakartaDate(new Date(Date.now() - (days - 1) * 86400_000)) + 'T00:00:00+07:00' : null)
}
