'use server'
import { z } from 'zod'
import { requireStaff } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { EditStaffSchema, HoursSchema, NewStaffSchema, OutletId, Password, SettingsSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

const BAD = { ok: false, error: 'bad_request' } as const
const WEAK = { ok: false, error: 'weak_password' } as const // Supabase can refuse passwords that are easy to guess

export async function saveSettings(input: unknown): Promise<Result> {
  await requireStaff({ admin: true })
  const p = SettingsSchema.safeParse(input)
  if (!p.success) return BAD
  const { error } = await supabaseAdmin.from('settings').update(p.data).eq('id', true)
  return error ? failed(error) : { ok: true }
}

export async function saveHours(outlet: string, input: unknown): Promise<Result> {
  await requireStaff({ admin: true })
  const p = HoursSchema.safeParse(input)
  if (!p.success) return BAD
  const { error } = await supabaseAdmin.from('outlets').update({ open_time: p.data.openTime, close_time: p.data.closeTime, slot_minutes: p.data.slotMinutes, lead_minutes: p.data.leadMinutes }).eq('id', OutletId.parse(outlet))
  return error ? failed(error) : { ok: true }
}

/** Gives an account exactly these outlets. */
async function setOutlets(id: string, outlets: string[]) {
  const now = await supabaseAdmin.from('staff_outlets').select('outlet_id').eq('user_id', id)
  if (now.error) return now.error
  const has = now.data.map((x) => x.outlet_id), add = outlets.filter((o) => !has.includes(o)), drop = has.filter((o) => !outlets.includes(o))
  if (add.length) { const { error } = await supabaseAdmin.from('staff_outlets').insert(add.map((outlet_id) => ({ user_id: id, outlet_id }))); if (error) return error }
  if (drop.length) { const { error } = await supabaseAdmin.from('staff_outlets').delete().eq('user_id', id).in('outlet_id', drop); if (error) return error }
  return null
}

/** Management always sees every outlet, so only outlet staff get a list. */
export async function createStaff(input: unknown): Promise<Result> {
  await requireStaff({ admin: true })
  const p = NewStaffSchema.safeParse(input)
  if (!p.success) return BAD
  const { name, email, password, role, outlets } = p.data
  const made = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true })
  if (made.error) return made.error.code === 'email_exists' ? { ok: false, error: 'email_taken' } : made.error.code === 'weak_password' ? WEAK : failed(made.error)
  const id = made.data.user.id
  const row = await supabaseAdmin.from('staff').insert({ user_id: id, name, email, role })
  const error = row.error ?? (await setOutlets(id, role === 'staff' ? outlets : []))
  if (!error) return { ok: true }
  await supabaseAdmin.auth.admin.deleteUser(id) // no half-made account: it would block this email
  return failed(error)
}

export async function updateStaff(id: string, input: unknown): Promise<Result> {
  const me = await requireStaff({ admin: true })
  const p = EditStaffSchema.safeParse(input), user = z.uuid().parse(id)
  if (!p.success) return BAD
  if (user === me.userId && p.data.role !== 'admin') return { ok: false, error: 'own_account' } // someone must stay in charge
  const { data, error } = await supabaseAdmin.from('staff').update({ name: p.data.name, role: p.data.role }).eq('user_id', user).select('user_id').maybeSingle()
  if (error) return failed(error)
  if (!data) return { ok: false, error: 'not_found' }
  const e = await setOutlets(user, p.data.role === 'staff' ? p.data.outlets : [])
  return e ? failed(e) : { ok: true }
}

/** Management hands the new password over itself; nobody can read the old one. Supabase then signs the account out on every tablet. */
export async function setStaffPassword(id: string, password: string): Promise<Result> {
  await requireStaff({ admin: true })
  const p = Password.safeParse(password), user = z.uuid().parse(id)
  if (!p.success) return { ok: false, error: 'bad_password' }
  const { data, error } = await supabaseAdmin.from('staff').select('user_id').eq('user_id', user).maybeSingle() // never the login of a customer
  if (error) return failed(error)
  if (!data) return { ok: false, error: 'not_found' }
  const r = await supabaseAdmin.auth.admin.updateUserById(user, { password: p.data })
  return !r.error ? { ok: true } : r.error.code === 'weak_password' ? WEAK : failed(r.error)
}

/** Off: every page and action refuses the account at once (requireStaff), and it can no longer sign in. */
export async function setStaffActive(id: string, active: boolean): Promise<Result> {
  const me = await requireStaff({ admin: true })
  const user = z.uuid().parse(id), on = z.boolean().parse(active)
  if (user === me.userId) return { ok: false, error: 'own_account' }
  const { data, error } = await supabaseAdmin.from('staff').update({ active: on }).eq('user_id', user).select('user_id').maybeSingle()
  if (error) return failed(error)
  if (!data) return { ok: false, error: 'not_found' }
  const ban = await supabaseAdmin.auth.admin.updateUserById(user, { ban_duration: on ? 'none' : '876000h' })
  return ban.error ? failed(ban.error) : { ok: true }
}
