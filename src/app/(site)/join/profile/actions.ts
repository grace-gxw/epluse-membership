'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { fileMode } from '@/lib/file-data'
import { getMember, safeNext } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().regex(/^\S+@\S+\.\S+$/, 'Enter a valid email').or(z.literal('')),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date').or(z.literal('')),
  consent: z.literal('on', 'Please accept the privacy policy to continue'),
})

export async function profileAction(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (fileMode) return { error: 'Sign-in opens soon.' }
  const p = schema.safeParse(Object.fromEntries(form))
  if (!p.success) return { error: p.error.issues[0].message }
  // User id and phone come from the verified session, never from the form.
  const g = await getMember()
  if (g.kind === 'anon') redirect('/join')
  if (g.kind === 'needs_profile') {
    if (!g.phone) return { error: 'This account has no phone number. Sign in with your phone.' }
    const { error } = await supabaseAdmin.rpc('ensure_member', {
      p_user: g.userId,
      p_phone: g.phone,
      p_name: p.data.name,
      p_email: p.data.email || null,
      p_birthday: p.data.birthday || null,
    })
    if (error) return { error: 'Could not save your profile, try again' }
  }
  redirect(safeNext(String(form.get('next') ?? '')))
}
