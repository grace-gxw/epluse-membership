import 'server-only'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { fileMode } from './file-data'
import { supabaseServer } from './supabase/server'

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) })
const OTHER = { staff: 'Ini akun manajemen. Masuk di halaman manajemen.', admin: 'Ini akun staf outlet. Masuk di halaman staf.' }

/** Outlet staff and management have the same kind of account, but each their own door. */
export async function signInStaff(form: FormData, role: 'staff' | 'admin'): Promise<{ error?: string }> {
  if (fileMode) return { error: 'Masuk staf baru bisa setelah database tersambung.' }
  const p = schema.safeParse(Object.fromEntries(form))
  if (!p.success) return { error: 'Isi email dan kata sandi.' }
  const sb = await supabaseServer()
  const { data, error } = await sb.auth.signInWithPassword(p.data)
  if (error) return { error: 'Email atau kata sandinya salah.' }
  const { data: row } = await sb.from('staff').select('active, role').eq('user_id', data.user.id).maybeSingle()
  if (!row?.active || row.role !== role) {
    await sb.auth.signOut({ scope: 'local' })
    return { error: row?.active ? OTHER[role] : 'Akun ini bukan akun staf, atau sudah dimatikan.' }
  }
  redirect(role === 'admin' ? '/office' : '/staff')
}

export async function signOutStaff(login: string) {
  await (await supabaseServer()).auth.signOut({ scope: 'local' }) // the same account may be open on another tablet
  redirect(login)
}
