'use server'
import { z } from 'zod'
import { requireStaff } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { deskMember } from '@/lib/office-data'
import { parseQr } from '@/lib/qr'
import { OutletId, receiptNo } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

type Desk = NonNullable<Awaited<ReturnType<typeof deskMember>>>
export type Request = { id: string; item: string; points: number; status: string; outlet: { id: string; name: string } }

/** The member behind a scanned QR code or a typed member code, and the item they want to redeem if the code carries one. */
export async function findMember(outlet: string, text: string): Promise<Result<{ member: Desk; request: Request | null }>> {
  await requireStaff({ outlet: OutletId.parse(outlet) })
  const typed = z.string().parse(text).slice(0, 200)
  const qr = parseQr(typed) ?? { code: typed.trim().toUpperCase() }
  const member = await deskMember(qr.code)
  if (!member) return { ok: false, error: 'not_found' }
  if (!z.uuid().safeParse(qr.requestId).success) return { ok: true, member, request: null }
  const { data, error } = await supabaseAdmin.from('counter_redemptions').select('id, points, status, product:products(name), outlet:outlets(id, name)')
    .eq('id', qr.requestId!).eq('member_id', member.id).maybeSingle()
  if (error) return failed(error)
  return { ok: true, member, request: data && { id: data.id, item: data.product.name, points: data.points, status: data.status, outlet: data.outlet } }
}

const Receipt = z.object({ outlet: OutletId, memberId: z.uuid(), receiptNo: z.string().max(60).transform(receiptNo), amount: z.number().int().min(0), drinks: z.number().int().min(0) })

/** One till receipt: points for the amount, a stamp for every drink. A receipt number counts once per outlet. */
export async function saveReceipt(input: unknown): Promise<Result<{ points: number; stamps: number }>> {
  const staff = await requireStaff()
  const p = Receipt.safeParse(input)
  if (!p.success) return { ok: false, error: 'bad_request' }
  const r = p.data
  const { data, error } = await supabaseAdmin.rpc('save_receipt', { p_actor: staff.userId, p_member: r.memberId, p_outlet: r.outlet, p_receipt_no: r.receiptNo, p_amount: r.amount, p_drinks: r.drinks })
  return error ? failed(error) : { ok: true, points: data.points, stamps: data.drinks }
}

export async function redeemFreeDrink(memberId: string, outlet: string): Promise<Result> {
  const staff = await requireStaff({ outlet: OutletId.parse(outlet) })
  const { error } = await supabaseAdmin.rpc('redeem_free_drink', { p_actor: staff.userId, p_member: z.uuid().parse(memberId), p_outlet: outlet })
  return error ? failed(error) : { ok: true }
}

/** Takes the points for the item in the member's code. The database checks that it was made for an outlet of this account. */
export async function confirmRedemption(requestId: string): Promise<Result> {
  const staff = await requireStaff()
  const { error } = await supabaseAdmin.rpc('confirm_counter_redemption', { p_actor: staff.userId, p_request: z.uuid().parse(requestId) })
  return error ? failed(error) : { ok: true }
}
