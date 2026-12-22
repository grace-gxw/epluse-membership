'use server'
import { z } from 'zod'
import { fileMode } from '@/lib/file-data'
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
  const { items, settings, promos } = await loadOutletCatalogue(outlet, isMember)
  const r = priceBag(lines, items, { fee: settings.serviceFee, divisor: settings.pointsDivisor, isMember, promos })
  return { ...r, pointsEarned: pointsEarned(r.total, r.fee, settings.earnRate) }
}

type Result = { ok: true; ref: string; redirectUrl?: string } | { ok: false; error: string; notices?: Notice[] }

export async function placeOrder(input: unknown): Promise<Result> {
  if (fileMode) return { ok: false, error: 'ordering_unavailable' }
  const gate = await getMember()
  if (gate.kind !== 'member') return { ok: false, error: 'login' }
  const parsed = PlaceOrderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'bad_request' }
  const i = parsed.data

  // A retry with the same key must return the stored order, before any pre-check sees changed state (held points, closed outlet).
  const existing = await supabaseAdmin.from('orders').select('id, ref, status').eq('member_id', gate.member.userId).eq('idempotency_key', i.idempotencyKey).maybeSingle()
  if (existing.error) return { ok: false, error: existing.error.message }
  if (existing.data) {
    const o = existing.data as { id: string; ref: string; status: string }
    if (o.status !== 'awaiting_payment') return { ok: true, ref: o.ref }
    const pay = await supabaseAdmin.from('payments').select('redirect_url').eq('order_id', o.id).maybeSingle()
    return { ok: true, ref: o.ref, redirectUrl: (pay.data as { redirect_url: string | null } | null)?.redirect_url ?? undefined }
  }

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

  // Two taps can arrive together and get the same order back. Only the one that takes this mark opens the payment;
  // the other sends the customer to the order page, where the payment link appears.
  const claim = await supabaseAdmin.from('payments').update({ snap_token: '' }).eq('order_id', order.id).is('snap_token', null).select('id').maybeSingle()
  if (!claim.error && !claim.data) return { ok: true, ref: order.ref }

  try {
    if (claim.error) throw new Error(claim.error.message)
    const paymentId = claim.data!.id
    const snap = await snapCreate({ paymentId, amount: prep.payload.total, name: i.pickupName,
      phone: prep.payload.pickup_phone, finishUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/orders/${order.ref}` })
    const up = await supabaseAdmin.from('payments').update({ snap_token: snap.token, redirect_url: snap.redirectUrl }).eq('id', paymentId)
    if (up.error) throw new Error(up.error.message)
    return { ok: true, ref: order.ref, redirectUrl: snap.redirectUrl }
  } catch (e) {
    // No Snap transaction exists, so no expiry notification will come: cancel now to release the points hold.
    console.error('payment start failed', order.id, e instanceof Error ? e.message : e)
    const c = await supabaseAdmin.rpc('set_order_status', { p_actor: gate.member.userId, p_order: order.id, p_to: 'cancelled' })
    if (c.error) console.error('cancel after payment failure failed', order.id, c.error.message)
    return { ok: false, error: 'payment_unavailable' }
  }
}
