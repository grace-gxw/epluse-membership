import 'server-only'
import { fileMode } from './file-data'
import type { Choice } from './options'
import { syncPayment } from './payments'
import { supabaseAdmin } from './supabase/admin'
import { supabaseServer } from './supabase/server'

export type OrderStatus = 'awaiting_payment' | 'received' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'refunded'
export type OrderItem = { productId: number; name: string; qty: number; unitPrice: number; options: Choice[]; note: string; free: boolean; pointsCost: number }
export type Order = {
  id: string; ref: string; outlet: { id: string; name: string }; service: 'dine_in' | 'take_away'; status: OrderStatus
  pickupName: string; pickupAt: string | null; createdAt: string
  payment: 'gateway' | 'counter'; paymentStatus: string
  subtotal: number; memberDiscount: number; promo: { name: string; discount: number } | null; fee: number; total: number
  pointsUsed: number; pointsEarned: number; items: OrderItem[]
  canCancel: boolean
  /** Paid, then cancelled: the outlet still has to give the money back. */
  refundDue: boolean
}

export const ORDER_COLUMNS = `id, ref, service, status, pickup_name, pickup_at, created_at, payment_method, payment_status, subtotal, member_discount, promo_name, promo_discount,
  fee, total, points_used, points_earned, outlet:outlets(id, name), items:order_items(product_id, name, qty, unit_price, options, note, is_free, points_cost)`

export type OrderRow = {
  id: string; ref: string; service: string; status: string; pickup_name: string; pickup_at: string | null; created_at: string; payment_method: string; payment_status: string
  subtotal: number; member_discount: number; promo_name: string | null; promo_discount: number; fee: number; total: number; points_used: number; points_earned: number
  outlet: { id: string; name: string }
  items: { product_id: number; name: string; qty: number; unit_price: number; options: unknown; note: string; is_free: boolean; points_cost: number }[]
}

/** The same rule as set_order_status: a member may stop an order until the outlet accepts it, but not once money has been paid. */
export const canCancel = (o: Pick<OrderRow, 'status' | 'payment_method' | 'payment_status' | 'total'>) =>
  o.status === 'awaiting_payment' || (o.status === 'received' && (o.total === 0 || (o.payment_method === 'counter' && o.payment_status === 'pending')))

export const toOrder = (r: OrderRow): Order => ({
  id: r.id, ref: r.ref, outlet: r.outlet, service: r.service as Order['service'], status: r.status as OrderStatus,
  pickupName: r.pickup_name, pickupAt: r.pickup_at, createdAt: r.created_at, payment: r.payment_method as Order['payment'], paymentStatus: r.payment_status,
  subtotal: r.subtotal, memberDiscount: r.member_discount, promo: r.promo_discount ? { name: r.promo_name ?? '', discount: r.promo_discount } : null, fee: r.fee, total: r.total,
  pointsUsed: r.points_used, pointsEarned: r.points_earned,
  items: r.items.map((i) => ({ productId: i.product_id, name: i.name, qty: i.qty, unitPrice: i.unit_price, options: i.options as Choice[], note: i.note, free: i.is_free, pointsCost: i.points_cost })),
  canCancel: canCancel(r), refundDue: r.status === 'cancelled' && r.payment_status === 'paid',
})

/** The member's latest orders, newest first. */
export async function loadMyOrders(userId: string, limit = 50): Promise<Order[]> {
  if (fileMode) return []
  const sb = await supabaseServer()
  const { data, error } = await sb.from('orders').select(ORDER_COLUMNS).eq('member_id', userId).order('created_at', { ascending: false }).limit(limit)
  if (error) throw new Error(error.message)
  return data.map(toOrder)
}

/** One order of this member with its steps, or null. An unpaid one is checked at Midtrans first: the customer may be back before the notification. */
export async function loadMyOrder(userId: string, ref: string): Promise<(Order & { events: { status: OrderStatus; at: string }[]; payUrl: string | null }) | null> {
  if (fileMode) return null
  const sb = await supabaseServer()
  const read = async () => {
    // The number has no year in it, so an old order can carry the same one: the newest is meant.
    const { data, error } = await sb.from('orders').select(`${ORDER_COLUMNS}, events:order_events(status, at)`).eq('member_id', userId).eq('ref', ref)
      // The signal is for Next.js: without one it answers the second read of a page with what the first one got.
      .order('created_at', { ascending: false }).limit(1).abortSignal(AbortSignal.timeout(10_000)).maybeSingle()
    if (error) throw new Error(error.message)
    return data
  }
  let row = await read(), payUrl: string | null = null
  if (row?.status === 'awaiting_payment') {
    const pay = await supabaseAdmin.from('payments').select('id, redirect_url').eq('order_id', row.id).maybeSingle()
    if (pay.data) {
      try { if (await syncPayment(pay.data.id) === 'ok') row = await read() } catch (e) { console.error('order page: payment status', row?.id, e) }
      if (row?.status === 'awaiting_payment') payUrl = pay.data.redirect_url
    }
  }
  if (!row) return null
  return { ...toOrder(row), payUrl, events: row.events.map((e) => ({ status: e.status as OrderStatus, at: e.at })).sort((a, b) => a.at.localeCompare(b.at)) }
}
