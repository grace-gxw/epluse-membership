'use server'
import { z } from 'zod'
import { requireStaff } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { storePicture } from '@/lib/pictures'
import { PromoSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

/** Makes a promo (no id) or changes one. Orders keep the name and discount they were placed with. */
export async function savePromo(input: unknown): Promise<Result<{ id: number }>> {
  const staff = await requireStaff({ admin: true })
  const p = PromoSchema.safeParse(input)
  if (!p.success) return { ok: false, error: 'bad_request' }
  const v = p.data
  const row = { name: v.name, title: v.title || null, type: v.type, value: v.value, buy_qty: v.buy, get_qty: v.get, product_ids: v.productIds, outlet_id: v.outlet, starts_on: v.from, ends_on: v.to,
    active: v.active, banner_path: v.banner, show_in_app: v.app, show_on_web: v.web }
  const { data, error } = v.id
    ? await supabaseAdmin.from('promos').update(row).eq('id', v.id).select('id').maybeSingle()
    : await supabaseAdmin.from('promos').insert({ ...row, created_by: staff.userId }).select('id').single()
  if (error) return failed(error)
  return data ? { ok: true, id: data.id } : { ok: false, error: 'not_found' }
}

export async function setPromoActive(id: number, active: boolean): Promise<Result> {
  await requireStaff({ admin: true })
  const { error } = await supabaseAdmin.from('promos').update({ active: z.boolean().parse(active) }).eq('id', z.number().int().parse(id))
  return error ? failed(error) : { ok: true }
}

/** Stores a banner; savePromo then puts its address on the promo. */
export async function uploadBanner(form: FormData): Promise<Result<{ url: string }>> {
  await requireStaff({ admin: true })
  return storePicture(form.get('file'), 'promos/')
}
