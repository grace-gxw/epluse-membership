import { z } from 'zod'
import type { BagLine } from './pricing'
import { PROMO_TYPES } from './promos'

export const OutletId = z.enum(['gmp', 'tri', 'sem', 'moi', 'tng', 'feb'])

export const ChoiceSchema = z.object({ group: z.string().max(60), choice: z.string().max(60), price: z.number().int().min(0) })

export const BagLineSchema: z.ZodType<BagLine> = z.object({
  key: z.string().max(200),
  productId: z.number().int(),
  qty: z.number().int().min(1).max(20),
  options: z.array(ChoiceSchema).max(10),
  note: z.string().max(140),
  free: z.boolean(),
  seenUnitPrice: z.number().int().min(0),
})

export const OptionGroupsSchema = z.array(z.object({
  name: z.string(),
  required: z.boolean(),
  default: z.string().optional(),
  choices: z.array(z.object({ name: z.string(), price: z.number().int().min(0) })),
}))

const day = (s: string) => { const d = new Date(s + 'T00:00:00Z'); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s) }

/** What a member may say about themselves. Email and birthday may stay empty. */
export const ProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().max(200).regex(/^\S+@\S+\.\S+$/, 'Enter a valid email').or(z.literal('')),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date')
    .refine((s) => day(s) && s >= '1900-01-01' && s <= new Date().toISOString().slice(0, 10), 'Enter a valid date').or(z.literal('')),
})

export const PlaceOrderSchema = z.object({
  outlet: OutletId,
  service: z.enum(['dine_in', 'take_away']),
  lines: z.array(BagLineSchema).min(1).max(50),
  pickupName: z.string().trim().min(1).max(60),
  pickupPhone: z.string(),
  pickupAt: z.string().nullable(),
  payment: z.enum(['gateway', 'counter']),
  /** What the page showed. When the server works out something else, the customer sees that first. */
  seenTotal: z.number().int(),
  seenPoints: z.number().int(),
  idempotencyKey: z.uuid(),
})

// ---- back office ----

/** A till receipt number the way it is stored: capitals, digits and dashes. */
export const receiptNo = (s: string) => s.toUpperCase().replace(/[^A-Z0-9-]/g, '')
export const Ids = z.array(z.number().int()).min(1).max(1000)

const whole = (min: number, max = 1_000_000_000) => z.number().int().min(min).max(max)
const Text = (max: number) => z.string().trim().min(1).max(max)

/** The keys are the columns of the settings row. */
export const SettingsSchema = z.object({
  earn_rate: whole(1), points_divisor: whole(1), points_expiry_months: whole(1, 120), welcome_points: whole(0), birthday_points: whole(0), service_fee: whole(0),
  stamp_goal: whole(1, 100), stamp_max_per_receipt: whole(1, 100), receipt_max_amount: whole(1),
  tiers: z.array(z.tuple([Text(30), whole(0)])).min(1).max(10)
    .refine((t) => t[0]?.[1] === 0 && t.every((x, i) => !i || x[1] > t[i - 1][1]), 'The first tier starts at 0 and each next one is higher')
    .refine((t) => new Set(t.map((x) => x[0].toLowerCase())).size === t.length, 'Every tier needs its own name'),
})
export type SettingsValues = z.infer<typeof SettingsSchema>

const Clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable()
/** Both times empty: always open. */
export const HoursSchema = z.object({ openTime: Clock, closeTime: Clock, slotMinutes: whole(5, 120), leadMinutes: whole(0, 240) })
  .refine((h) => (h.openTime === null ? h.closeTime === null : h.closeTime !== null && h.closeTime > h.openTime), 'Closing time must be after opening time')

const Role = z.object({ name: Text(60), role: z.enum(['admin', 'staff']), outlets: z.array(OutletId).max(20) })
const hasOutlet = (s: { role: string; outlets: string[] }) => s.role === 'admin' || s.outlets.length > 0
export const EditStaffSchema = Role.refine(hasOutlet, 'Pick at least one outlet')
export const Password = z.string().min(12).max(72)
export const NewStaffSchema = Role.extend({ email: z.email().max(200).transform((s) => s.toLowerCase()), password: Password }).refine(hasOutlet, 'Pick at least one outlet')

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(day)
/** A picture of ours: from the storage bucket or from public/. */
const Picture = z.string().max(500).refine((s) => s.startsWith('/assets/') || s.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/products/')).nullable()
export const PromoSchema = z.object({
  id: whole(1).optional(), name: Text(80), title: z.string().trim().max(80).nullable(), type: z.enum(PROMO_TYPES), value: whole(1).nullable(), buy: whole(1, 20).nullable(), get: whole(1, 20).nullable(),
  productIds: z.array(whole(1)).max(1000), outlet: OutletId.nullable(), from: Day, to: Day, active: z.boolean(), app: z.boolean(), web: z.boolean(), banner: Picture,
}).refine((p) => p.to >= p.from, 'The last day is before the first')
  .refine((p) => ({ percent: !!p.value && p.value <= 100, second_cup: !!p.value && p.value <= 100, member_price: !!p.value && p.productIds.length > 0, buy_x_get_y: !!p.buy && !!p.get })[p.type], 'Fill in the discount')
  // What was typed for another kind of promo is dropped.
  .transform((p) => (p.type === 'buy_x_get_y' ? { ...p, value: null } : { ...p, buy: null, get: null }))

export const ProductSchema = z.object({
  id: whole(1).optional(), name: Text(80), categoryId: whole(1), kind: z.enum(['drink', 'food', 'display']), price: whole(0, 100_000_000).optional(), description: z.string().trim().max(500),
  sku: z.string().trim().max(40), prepMinutes: whole(0, 240).nullable(), options: OptionGroupsSchema, pairId: whole(1).nullable(), photoChecked: z.boolean(),
  drinkProfile: z.object({ temps: z.enum(['both', 'hot', 'iced']), sugar: z.boolean(), ice: z.boolean(), milk: z.boolean() }).nullable(),
}).refine((p) => p.id || p.price !== undefined || p.kind === 'display', 'A new item needs a price')
