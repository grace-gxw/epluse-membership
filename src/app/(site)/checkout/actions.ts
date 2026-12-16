'use server'
import { z } from 'zod'
import { getMember } from '@/lib/auth'
import { loadOutletCatalogue } from '@/lib/catalogue'
import { snapCreate } from '@/lib/midtrans'
import { prepareOrder } from '@/lib/order'
import type { Notice } from '@/lib/pricing'
import { pointsEarned, priceBag } from '@/lib/pricing'
import { BagLineSchema, OutletId, PlaceOrderSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

const PriceSchema = z.object({ outlet: OutletId, lines: z.array(BagLineSchema).max(50) })

// Read-only: prices a bag so the page can show totals; never writes.
export async function priceBagAction(i: { outlet: string; lines: z.infer<typeof BagLineSchema>[] }) {
  const { outlet, lines } = PriceSchema.parse(i)
  const isMember = (await getMember()).kind === 'member'
  const { items, settings } = await loadOutletCatalogue(outlet, isMember)
  const r = priceBag(lines, items, { fee: settings.serviceFee, divisor: settings.pointsDivisor, isMember })
  return { ...r, pointsEarned: pointsEarned(r.total, r.fee, settings.earnRate) }
}

type Result = { ok: true; ref: string; redirectUrl?: string } | { ok: false; error: string; notices?: Notice[] }

export async function placeOrder(input: unknown): Promise<Result> {
  const gate = await getMember()
  if (gate.kind !== 'member') return { ok: false, error: 'login' }
  const parsed = PlaceOrderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'bad_request' }
  const i = parsed.data

  // Prices come from the database only; the client's seenUnitPrice just detects changes.
  const cat = await loadOutletCatalogue(i.outlet, true)
  const bal = await supabaseAdmin.rpc('member_balance', { p_member: gate.member.userId })
  if (bal.error) return { ok: false, error: bal.error.message }
  const balance = (bal.data as { balance: number }[] | null)?.[0]?.balance ?? 0

  const prep = prepareOrder(i, cat, gate.member, balance, new Date())
  if (!prep.ok) return prep

  const created = await supabaseAdmin.rpc('create_order', { p: prep.payload })
  if (created.error) return { ok: false, error: created.error.message }
  const order = created.data as { id: string; ref: string; status: string }
  if (i.payment !== 'gateway' || prep.payload.total <= 0 || order.status !== 'awaiting_payment') return { ok: true, ref: order.ref }

  // If this fails the order stays awaiting_payment; Midtrans expiry / hold release cleans it up.
  try {
    const pay = await supabaseAdmin.from('payments').select('id, redirect_url').eq('order_id', order.id).single()
    if (pay.error) throw new Error(pay.error.message)
    if (pay.data.redirect_url) return { ok: true, ref: order.ref, redirectUrl: pay.data.redirect_url }   // idempotent replay
    const snap = await snapCreate({ paymentId: pay.data.id, amount: prep.payload.total, name: i.pickupName,
      phone: prep.payload.pickup_phone, finishUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/orders/${order.ref}` })
    const up = await supabaseAdmin.from('payments').update({ snap_token: snap.token, redirect_url: snap.redirectUrl }).eq('id', pay.data.id)
    if (up.error) throw new Error(up.error.message)
    return { ok: true, ref: order.ref, redirectUrl: snap.redirectUrl }
  } catch {
    return { ok: false, error: 'payment_unavailable' }
  }
}
