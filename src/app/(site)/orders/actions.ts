'use server'
import { z } from 'zod'
import { getMember } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { flatItems } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'
import { reorderLines } from '@/lib/order-view'
import { loadMyOrder } from '@/lib/orders'
import { supabaseAdmin } from '@/lib/supabase/admin'

/** A member stops their own order. Money that has just arrived counts first: loadMyOrder asks Midtrans. */
export async function cancelOrder(ref: string): Promise<Result> {
  const gate = await getMember()
  if (gate.kind !== 'member') return { ok: false, error: 'login' }
  const order = await loadMyOrder(gate.member.userId, z.string().max(40).parse(ref))
  if (!order) return { ok: false, error: 'not_found' }
  if (!order.canCancel) return { ok: false, error: 'cannot_cancel' }
  const { error } = await supabaseAdmin.rpc('set_order_status', { p_actor: gate.member.userId, p_order: order.id, p_to: 'cancelled' })
  // Accepted by the outlet in the same second.
  if (error?.message === 'forbidden') return { ok: false, error: 'cannot_cancel' }
  return error ? failed(error) : { ok: true }
}

/** What is needed to put an old order in the bag again. The bag itself lives in the browser. */
export async function reorder(ref: string): Promise<Result<{ outlet: string } & ReturnType<typeof reorderLines>>> {
  const gate = await getMember()
  if (gate.kind !== 'member') return { ok: false, error: 'login' }
  const order = await loadMyOrder(gate.member.userId, z.string().max(40).parse(ref))
  const page = order && await loadMenuPage(order.outlet.id)
  return page ? { ok: true, outlet: order.outlet.id, ...reorderLines(order.items, flatItems(page.menu)) } : { ok: false, error: 'not_found' }
}
