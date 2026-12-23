'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getMember } from '@/lib/auth'
import { failed, type Result } from '@/lib/errors'
import { OutletId, ProfileSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { supabaseServer } from '@/lib/supabase/server'

const signedIn = async () => { const g = await getMember(); return g.kind === 'member' ? g.member : null }
const LOGIN = { ok: false, error: 'login' } as const

export async function updateProfile(input: unknown): Promise<Result> {
  const m = await signedIn()
  if (!m) return LOGIN
  const p = ProfileSchema.safeParse(input)
  if (!p.success) return { ok: false, error: 'bad_profile' }
  const { error } = await supabaseAdmin.from('members').update({ name: p.data.name, email: p.data.email || null, birthday: p.data.birthday || null }).eq('user_id', m.userId)
  return error ? failed(error) : { ok: true }
}

export async function claimBirthday(): Promise<Result<{ points: number }>> {
  const m = await signedIn()
  if (!m) return LOGIN
  const { data, error } = await supabaseAdmin.rpc('claim_birthday', { p_member: m.userId })
  return error ? failed(error) : { ok: true, points: data.points }
}

/** Makes the request behind the QR code that staff scan. The points only leave when they confirm. A new request replaces the old one. */
export async function requestRedemption(outlet: string, productId: number): Promise<Result<{ requestId: string; points: number }>> {
  const m = await signedIn()
  if (!m) return LOGIN
  const { data, error } = await supabaseAdmin.rpc('request_counter_redemption', { p_member: m.userId, p_outlet: OutletId.parse(outlet), p_product: z.number().int().parse(productId) })
  return error ? failed(error) : { ok: true, requestId: data.id, points: data.points }
}

export async function signOut() {
  await (await supabaseServer()).auth.signOut()
  redirect('/home')
}
