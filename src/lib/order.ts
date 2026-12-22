import type { z } from 'zod'
import type { Member } from './auth'
import type { OutletCatalogue } from './catalogue'
import { validateChoices } from './options'
import { isPickupPhone, normalizePhone } from './phone'
import { priceBag, type Notice } from './pricing'
import type { PlaceOrderSchema } from './schemas'
import { isOpen, pickupSlots } from './slots'

export type CreateOrderPayload = {
  member_id: string; outlet_id: string; idempotency_key: string; service: 'dine_in' | 'take_away'
  pickup_name: string; pickup_phone: string; pickup_at: string | null
  payment_method: 'gateway' | 'counter'
  subtotal: number; member_discount: number; promo_id: number | null; promo_name: string | null; promo_discount: number
  fee: number; total: number; points_used: number
  items: { product_id: number; name: string; qty: number; unit_price: number
           options: { group: string; choice: string; price: number }[]; note: string
           is_free: boolean; points_cost: number }[]
}
export type PrepareError = 'closed' | 'bad_slot' | 'bad_phone' | 'bad_options' | 'insufficient_points' | 'changed'

export function prepareOrder(input: z.infer<typeof PlaceOrderSchema>, cat: OutletCatalogue, member: Member, balance: number, now: Date):
  { ok: true; payload: CreateOrderPayload } | { ok: false; error: PrepareError; notices?: Notice[] } {
  if (!isOpen(now, cat.outlet)) return { ok: false, error: 'closed' }
  if (!isPickupPhone(input.pickupPhone)) return { ok: false, error: 'bad_phone' }
  const phone = normalizePhone(input.pickupPhone)
  if (!phone) return { ok: false, error: 'bad_phone' }

  const { asap, slots } = pickupSlots(now, cat.outlet)
  if (input.pickupAt === null ? !asap : !slots.includes(input.pickupAt)) return { ok: false, error: 'bad_slot' }

  // Display-only products can't be ordered; they leave the bag through a notice, not silently.
  const notices: Notice[] = []
  const lines = input.lines.filter((l) => {
    const it = cat.items.get(l.productId)
    if (it && !it.orderable) notices.push({ kind: 'removed', productId: l.productId, name: it.name })
    return !it || it.orderable
  })
  for (const l of lines) {
    if (cat.items.has(l.productId) && validateChoices(cat.groups.get(l.productId) ?? [], l.options)) return { ok: false, error: 'bad_options' }
  }

  const priced = priceBag(lines, cat.items, { fee: cat.settings.serviceFee, divisor: cat.settings.pointsDivisor, isMember: true, promos: cat.promos })
  notices.push(...priced.notices)
  // Also without a notice the amount can differ: a promo that ended at midnight, a new service fee, another points price.
  if (notices.length || priced.total !== input.seenTotal || priced.pointsUsed !== input.seenPoints) return { ok: false, error: 'changed', notices }
  if (priced.pointsUsed > balance) return { ok: false, error: 'insufficient_points' }

  return {
    ok: true,
    payload: {
      member_id: member.userId, outlet_id: input.outlet, idempotency_key: input.idempotencyKey, service: input.service,
      pickup_name: input.pickupName, pickup_phone: phone, pickup_at: input.pickupAt,
      payment_method: input.payment,
      subtotal: priced.subtotal, member_discount: priced.memberDiscount,
      promo_id: priced.promo?.id ?? null, promo_name: priced.promo?.name ?? null, promo_discount: priced.promoDiscount, fee: priced.fee, total: priced.total, points_used: priced.pointsUsed,
      items: priced.lines.map((l) => ({ product_id: l.productId, name: l.name, qty: l.qty, unit_price: l.unitPrice,
        options: l.options, note: l.note, is_free: l.free, points_cost: l.pointsCost })),
    },
  }
}
