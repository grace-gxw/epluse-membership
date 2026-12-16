'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getMember, safeNext } from '@/lib/auth'
import { normalizePhone } from '@/lib/phone'
import { supabaseServer } from '@/lib/supabase/server'

export type JoinState = { step: 'phone' | 'code'; phone?: string; error?: string }

const code = z.string().regex(/^\d{6}$/, 'Enter the 6-digit code')

export async function joinAction(_: JoinState, form: FormData): Promise<JoinState> {
  const sb = await supabaseServer()
  const next = safeNext(String(form.get('next') ?? ''))
  if (form.get('step') === 'phone') {
    const phone = normalizePhone(String(form.get('phone') ?? ''))
    if (!phone) return { step: 'phone', error: 'Enter a valid phone number' }
    const { error } = await sb.auth.signInWithOtp({ phone })
    return error ? { step: 'phone', error: 'Could not send the code, try again' } : { step: 'code', phone }
  }
  const phone = normalizePhone(String(form.get('phone') ?? ''))
  const token = code.safeParse(form.get('code'))
  if (!phone) return { step: 'phone', error: 'Enter a valid phone number' }
  if (!token.success) return { step: 'code', phone, error: token.error.issues[0].message }
  const { error } = await sb.auth.verifyOtp({ phone, token: token.data, type: 'sms' })
  if (error) return { step: 'code', phone, error: 'Wrong or expired code' }
  const g = await getMember()
  redirect(g.kind === 'needs_profile' ? `/join/profile?next=${encodeURIComponent(next)}` : next)
}
