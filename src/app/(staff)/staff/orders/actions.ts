'use server'
import { z } from 'zod'
import { requireStaff } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { Ids, OutletId, receiptNo } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

const Move = z.object({ id: z.uuid(), to: z.enum(['confirmed', 'preparing', 'ready', 'completed', 'cancelled', 'refunded']), receipt: z.string().max(60).optional() })

/** Moves an order one step. The database decides whether this account may do it; a refund is for management. */
export async function setStatus(orderId: string, to: string, receipt?: string): Promise<Result> {
  const staff = await requireStaff()
  const p = Move.safeParse({ id: orderId, to, receipt })
  if (!p.success) return { ok: false, error: 'bad_request' }
  const typed = p.data.receipt?.trim(), no = receiptNo(typed ?? '')
  if (typed && !no) return { ok: false, error: 'invalid_receipt' }
  const { error } = await supabaseAdmin.rpc('set_order_status', { p_actor: staff.userId, p_order: p.data.id, p_to: p.data.to, p_receipt_no: no || null })
  return error ? failed(error) : { ok: true }
}

/** Marks items as sold out, or back on the menu, at one outlet. */
export async function setAvailability(outlet: string, ids: number[], available: boolean): Promise<Result> {
  const staff = await requireStaff({ outlet: OutletId.parse(outlet) })
  const { error } = await supabaseAdmin.rpc('update_outlet_products', { p_actor: staff.userId, p_outlet: outlet, p_products: Ids.parse(ids), p_available: z.boolean().parse(available) })
  return error ? failed(error) : { ok: true }
}
