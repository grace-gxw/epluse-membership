'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { fileMode } from '@/lib/file-data'
import { supabaseServer } from '@/lib/supabase/server'

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) })

export async function staffLoginAction(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (fileMode) return { error: 'Staff sign-in needs the database.' }
  const p = schema.safeParse(Object.fromEntries(form))
  if (!p.success) return { error: 'Enter your email and password' }
  const sb = await supabaseServer()
  const { data, error } = await sb.auth.signInWithPassword(p.data)
  if (error) return { error: 'Wrong email or password' }
  const { data: row } = await sb.from('staff').select('active').eq('user_id', data.user.id).maybeSingle()
  if (!row?.active) {
    await sb.auth.signOut()
    return { error: 'Not a staff account' }
  }
  redirect('/staff/orders')
}
