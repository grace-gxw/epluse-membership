import { beforeEach, expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:54321' }) // these tests cover database mode

const rpc = vi.fn()
const signOut = vi.fn()
let user: { id: string; phone?: string } | null
let row: Record<string, unknown> | null
const sb = {
  auth: {
    getUser: async () => ({ data: { user } }),
    signInWithPassword: async () => ({ data: { user }, error: null }),
    signOut,
  },
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row }) }) }) }),
}
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => sb }))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: { rpc: (...a: unknown[]) => rpc(...a) } }))
vi.mock('next/navigation', () => ({
  redirect: (u: string) => { throw new Error('redirect:' + u) },
  notFound: vi.fn(),
}))

import { profileAction } from '@/app/(site)/join/profile/actions'
import { officeLoginAction } from '@/app/(office)/office/login/actions'
import { staffLoginAction } from '@/app/(staff)/staff/login/actions'

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f }

beforeEach(() => { rpc.mockReset(); signOut.mockReset(); row = null })

test('profile: no phone on the session -> error, ensure_member not called', async () => {
  user = { id: 'u1' }
  const r = await profileAction({}, fd({ name: 'Ann', email: '', birthday: '', consent: 'on' }))
  expect(r.error).toBeTruthy()
  expect(rpc).not.toHaveBeenCalled()
})

test('profile: a refused form comes back with what was typed', async () => {
  user = { id: 'u1', phone: '6281200000001' }
  const typed = { name: 'Ann', email: 'ann@example.com', birthday: '2999-01-01', consent: 'on', next: '/bag' }
  const r = await profileAction({}, fd(typed))
  expect(r.error).toBeTruthy()
  expect(r.values).toMatchObject({ name: 'Ann', email: 'ann@example.com', birthday: '2999-01-01', consent: 'on' })
})

test('profile: phone present -> ensure_member called with session phone', async () => {
  user = { id: 'u1', phone: '6281200000001' }
  rpc.mockResolvedValue({ error: null })
  await expect(profileAction({}, fd({ name: 'Ann', email: '', birthday: '', consent: 'on', next: '/x' }))).rejects.toThrow('redirect:/x')
  expect(rpc).toHaveBeenCalledWith('ensure_member', expect.objectContaining({ p_user: 'u1', p_phone: '+6281200000001' }))
})

test('staff login: non-staff account is signed out with an error', async () => {
  user = { id: 'u2' }
  row = null
  const r = await staffLoginAction({}, fd({ email: 'a@b.co', password: 'x' }))
  expect(r).toEqual({ error: 'Akun ini bukan akun staf, atau sudah dimatikan.' })
  expect(signOut).toHaveBeenCalled()
})

test('staff login: each kind of account has its own door', async () => {
  const typed = { email: 'a@b.co', password: 'x' }
  user = { id: 'u3' }
  row = { active: true, role: 'staff' }
  await expect(staffLoginAction({}, fd(typed))).rejects.toThrow(/^redirect:\/staff$/)
  expect(signOut).not.toHaveBeenCalled()
  expect(await officeLoginAction({}, fd(typed))).toEqual({ error: 'Ini akun staf outlet. Masuk di halaman staf.' })
  expect(signOut).toHaveBeenCalledTimes(1)
  row = { active: true, role: 'admin' }
  await expect(officeLoginAction({}, fd(typed))).rejects.toThrow(/^redirect:\/office$/)
  expect(await staffLoginAction({}, fd(typed))).toEqual({ error: 'Ini akun manajemen. Masuk di halaman manajemen.' })
  expect(signOut).toHaveBeenCalledTimes(2)
})
