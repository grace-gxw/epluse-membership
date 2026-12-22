import { z } from 'zod'
import type { BagLine } from './pricing'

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

export const PlaceOrderSchema = z.object({
  outlet: OutletId,
  service: z.enum(['dine_in', 'take_away']),
  lines: z.array(BagLineSchema).min(1).max(50),
  pickupName: z.string().trim().min(1).max(60),
  pickupPhone: z.string(),
  pickupAt: z.string().nullable(),
  payment: z.enum(['gateway', 'counter']),
  idempotencyKey: z.uuid(),
})
