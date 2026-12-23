import { notFound, redirect } from 'next/navigation'
import { fileMode } from '@/lib/file-data'
import { normalizePhone } from '@/lib/phone'
import { supabaseServer } from '@/lib/supabase/server'

export type Member = { userId: string; code: string; name: string; email: string | null; phone: string; birthday: string | null }
export type Staff = { userId: string; name: string; role: 'admin' | 'staff'; outlets: string[] }
export type Gate =
  | { kind: 'anon' }
  | { kind: 'needs_profile'; userId: string; phone: string }
  | { kind: 'member'; member: Member }

/** Open-redirect guard: only same-site absolute paths. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : '/home'
}

export function memberGate(user: { id: string; phone?: string } | null, member: Member | null): Gate {
  if (!user) return { kind: 'anon' }
  if (member) return { kind: 'member', member }
  // Supabase keeps the full international number, but without the plus sign.
  return { kind: 'needs_profile', userId: user.id, phone: normalizePhone('+' + (user.phone ?? '').replace('+', '')) ?? '' }
}

export function canUseOutlet(s: Staff, outlet: string): boolean {
  return s.role === 'admin' || s.outlets.includes(outlet)
}

export async function getMember(): Promise<Gate> {
  if (fileMode) return { kind: 'anon' }
  const sb = await supabaseServer()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return { kind: 'anon' }
  const { data: r } = await sb.from('members').select('user_id, code, name, email, phone, birthday').eq('user_id', user.id).maybeSingle()
  const member: Member | null = r
    ? { userId: r.user_id, code: r.code, name: r.name, email: r.email, phone: r.phone ?? '', birthday: r.birthday }
    : null
  return memberGate(user, member)
}

export async function requireMember(next: string): Promise<Member> {
  const g = await getMember()
  const n = encodeURIComponent(safeNext(next))
  if (g.kind === 'anon') redirect(`/join?next=${n}`)
  if (g.kind === 'needs_profile') redirect(`/join/profile?next=${n}`)
  return g.member
}

export async function requireStaff(o: { admin?: boolean; outlet?: string } = {}): Promise<Staff> {
  const login = o.admin ? '/office/login' : '/staff/login'
  if (fileMode) redirect(login)
  const sb = await supabaseServer()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) redirect(login)
  const { data: r } = await sb.from('staff').select('user_id, name, role, active').eq('user_id', user.id).maybeSingle()
  if (!r || !r.active) redirect(login)
  const { data: so } = await sb.from('staff_outlets').select('outlet_id').eq('user_id', user.id)
  const staff: Staff = { userId: r.user_id, name: r.name, role: r.role as Staff['role'], outlets: (so ?? []).map((x) => x.outlet_id) }
  if (o.admin && staff.role !== 'admin') notFound()
  if (o.outlet && !canUseOutlet(staff, o.outlet)) notFound()
  return staff
}
