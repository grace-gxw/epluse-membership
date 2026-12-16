'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requireStaff } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase/server'

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) })

export async function staffLoginAction(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const p = schema.safeParse(Object.fromEntries(form))
  if (!p.success) return { error: 'Enter your email and password' }
  const sb = await supabaseServer()
  const { error } = await sb.auth.signInWithPassword(p.data)
  if (error) return { error: 'Wrong email or password' }
  await requireStaff() // redirects back here if the account is not active staff
  redirect('/staff/orders')
}
