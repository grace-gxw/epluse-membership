'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { fileMode } from '@/lib/file-data'
import { supabaseServer } from '@/lib/supabase/server'

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) })

export async function staffLoginAction(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (fileMode) return { error: 'Masuk staf baru bisa setelah database tersambung.' }
  const p = schema.safeParse(Object.fromEntries(form))
  if (!p.success) return { error: 'Isi email dan kata sandi.' }
  const sb = await supabaseServer()
  const { data, error } = await sb.auth.signInWithPassword(p.data)
  if (error) return { error: 'Email atau kata sandinya salah.' }
  const { data: row } = await sb.from('staff').select('active').eq('user_id', data.user.id).maybeSingle()
  if (!row?.active) {
    await sb.auth.signOut()
    return { error: 'Akun ini bukan akun staf, atau sudah dimatikan.' }
  }
  redirect('/staff') // every role has its own first page
}

export async function staffSignOut() {
  await (await supabaseServer()).auth.signOut({ scope: 'local' }) // the same account may be open on another tablet
  redirect('/staff/login')
}
