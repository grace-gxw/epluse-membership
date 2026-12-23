'use server'
import { z } from 'zod'
import { setAvailability } from '@/app/(staff)/staff/orders/actions'
import { requireStaff } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { parseImport, type ImportError } from '@/lib/import'
import { storePicture } from '@/lib/pictures'
import { Ids, OutletId, ProductSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

// Management only. What a person types is checked and answered; ids and flags come from the page itself, so a wrong one throws.
const admin = () => requireStaff({ admin: true })
const Rupiah = z.number().int().min(0).max(100_000_000)
const Name = z.string().trim().min(1).max(60)
const BAD = { ok: false, error: 'bad_request' } as const
const done = (error: { message: string; code?: string } | null): Result => (!error ? { ok: true } : error.code === '23505' ? { ok: false, error: 'name_taken' } : failed(error))

/** Makes an item (no id) at every outlet, or changes one. The price here is only for a new item; use setPrice after that. */
export async function saveProduct(input: unknown): Promise<Result<{ id: number }>> {
  const staff = await admin()
  const p = ProductSchema.safeParse(input)
  if (!p.success) return BAD
  const v = p.data
  const { data, error } = await supabaseAdmin.rpc('save_product', { p_actor: staff.userId, p: { id: v.id ?? null, name: v.name, category_id: v.categoryId, kind: v.kind, price: v.price ?? null, description: v.description,
    sku: v.sku, prep_minutes: v.prepMinutes, drink_profile: v.kind === 'drink' ? v.drinkProfile : null, option_groups: v.options, pair_product_id: v.pairId, photo_checked: v.photoChecked } })
  return error ? failed(error) : { ok: true, id: data.id }
}

async function perOutlet(outlets: string[], ids: number[], column: 'p_price' | 'p_cost', amount: number): Promise<Result> {
  const staff = await admin()
  if (!Rupiah.safeParse(amount).success) return BAD
  const products = Ids.parse(ids)
  for (const p_outlet of z.array(OutletId).min(1).parse(outlets)) {
    const { error } = await supabaseAdmin.rpc('update_outlet_products', { p_actor: staff.userId, p_outlet, p_products: products, [column]: amount })
    if (error) return failed(error)
  }
  return { ok: true }
}
export async function setPrice(outlets: string[], ids: number[], price: number): Promise<Result> { return perOutlet(outlets, ids, 'p_price', price) }
/** The ingredient cost decides how many points an item costs. Zero: it cannot be redeemed. */
export async function setCost(outlets: string[], ids: number[], cost: number): Promise<Result> { return perOutlet(outlets, ids, 'p_cost', cost) }

export async function archiveProducts(ids: number[], archived: boolean): Promise<Result> {
  await admin()
  return done((await supabaseAdmin.from('products').update({ archived: z.boolean().parse(archived) }).in('id', Ids.parse(ids))).error)
}
export async function moveProducts(ids: number[], categoryId: number): Promise<Result> {
  await admin()
  return done((await supabaseAdmin.from('products').update({ category_id: z.number().int().parse(categoryId) }).in('id', Ids.parse(ids))).error)
}

/** Stores the picture and puts it on the item. A new picture still has to be checked. */
export async function uploadPhoto(productId: number, form: FormData): Promise<Result<{ url: string }>> {
  await admin()
  const id = z.number().int().parse(productId), r = await storePicture(form.get('file'), `items/${id}-`)
  if (!r.ok) return r
  const { error } = await supabaseAdmin.from('products').update({ image_path: r.url, photo_checked: false }).eq('id', id)
  return error ? failed(error) : r
}

/** Good lines are saved together or not at all; lines that cannot be read come back by number. */
export async function importProducts(text: string): Promise<Result<{ created: number; updated: number; errors: ImportError[] }>> {
  const staff = await admin()
  if (!z.string().max(200_000).safeParse(text).success) return BAD
  const { rows, errors } = parseImport(text)
  if (!rows.length) return { ok: true, created: 0, updated: 0, errors }
  const { data, error } = await supabaseAdmin.rpc('import_products', { p_actor: staff.userId, p_rows: rows })
  return error ? failed(error) : { ok: true, ...(data as { created: number; updated: number }), errors }
}

export async function addCategory(name: string): Promise<Result> {
  await admin()
  const p = Name.safeParse(name)
  if (!p.success) return BAD
  const last = await supabaseAdmin.from('categories').select('sort').order('sort', { ascending: false }).limit(1)
  if (last.error) return failed(last.error)
  return done((await supabaseAdmin.from('categories').insert({ name: p.data, sort: (last.data[0]?.sort ?? 0) + 1 })).error)
}
export async function renameCategory(id: number, name: string): Promise<Result> {
  await admin()
  const p = Name.safeParse(name)
  if (!p.success) return BAD
  return done((await supabaseAdmin.from('categories').update({ name: p.data }).eq('id', z.number().int().parse(id))).error)
}
/** A hidden category and what is in it are not on the customers' menu. */
export async function hideCategory(id: number, hidden: boolean): Promise<Result> {
  await admin()
  return done((await supabaseAdmin.from('categories').update({ hidden: z.boolean().parse(hidden) }).eq('id', z.number().int().parse(id))).error)
}
/** Trades places with the category above. */
export async function moveCategory(id: number): Promise<Result> {
  await admin()
  const { data, error } = await supabaseAdmin.from('categories').select('id, sort').order('sort').order('id')
  if (error) return failed(error)
  const order = data.map((c) => c.id), at = order.indexOf(id)
  if (at < 0) return { ok: false, error: 'not_found' }
  if (at === 0) return { ok: true }
  ;[order[at], order[at - 1]] = [order[at - 1], order[at]]
  for (const [i, c] of order.entries()) {
    if (data.find((x) => x.id === c)!.sort === i + 1) continue
    const r = await supabaseAdmin.from('categories').update({ sort: i + 1 }).eq('id', c)
    if (r.error) return failed(r.error)
  }
  return { ok: true }
}
export async function deleteCategory(id: number): Promise<Result> {
  await admin()
  const { error } = await supabaseAdmin.from('categories').delete().eq('id', z.number().int().parse(id))
  return error?.code === '23503' ? { ok: false, error: 'category_not_empty' } : done(error)
}

/** Outlet staff may change this too, for their own outlet. */
export async function setItemsAvailable(outlet: string, ids: number[], available: boolean) { await admin(); return setAvailability(outlet, ids, available) }
