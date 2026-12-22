'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { fileMode } from '@/lib/file-data'
import { getMember, safeNext } from '@/lib/auth'
import { ProfileSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

const schema = ProfileSchema.extend({
  consent: z.literal('on', 'Please accept the privacy policy to continue'),
})

export type ProfileState = { error?: string; values?: Record<string, FormDataEntryValue> }

export async function profileAction(_: ProfileState, form: FormData): Promise<ProfileState> {
  if (fileMode) return { error: 'Sign-in opens soon.' }
  const values = Object.fromEntries(form), no = (error: string) => ({ error, values }) // the form is emptied after every try, so it needs these to fill itself again
  const p = schema.safeParse(values)
  if (!p.success) return no(p.error.issues[0].message)
  // User id and phone come from the verified session, never from the form.
  const g = await getMember()
  if (g.kind === 'anon') redirect('/join')
  if (g.kind === 'needs_profile') {
    if (!g.phone) return no('This account has no phone number. Sign in with your phone.')
    const { error } = await supabaseAdmin.rpc('ensure_member', {
      p_user: g.userId,
      p_phone: g.phone,
      p_name: p.data.name,
      p_email: p.data.email || null,
      p_birthday: p.data.birthday || null,
    })
    if (error) return no('Could not save your profile, try again')
  }
  redirect(safeNext(String(form.get('next') ?? '')))
}
