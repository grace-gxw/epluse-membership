import { expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:54321' }) // these tests cover database mode

vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn(), notFound: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: vi.fn() }))

import { canUseOutlet, memberGate, safeNext } from '@/lib/auth'

test('memberGate', () => {
  expect(memberGate(null, null)).toEqual({ kind: 'anon' })
  // Review Focus #5: OTP passed but profile not filled in
  expect(memberGate({ id: 'u1', phone: '6281200000001' }, null)).toEqual({ kind: 'needs_profile', userId: 'u1', phone: '+6281200000001' })
  // The auth server stores every number without its plus sign, also one from Singapore.
  expect(memberGate({ id: 'u1', phone: '6591234567' }, null)).toMatchObject({ phone: '+6591234567' })
  expect(memberGate({ id: 'u1', phone: '' }, null)).toMatchObject({ phone: '' })
})

test('canUseOutlet', () => {
  expect(canUseOutlet({ userId: 'a', name: 'A', role: 'admin', outlets: [] }, 'feb')).toBe(true)
  expect(canUseOutlet({ userId: 's', name: 'S', role: 'staff', outlets: ['gmp'] }, 'tri')).toBe(false)
  expect(canUseOutlet({ userId: 's', name: 'S', role: 'staff', outlets: ['gmp'] }, 'gmp')).toBe(true)
})

test('safeNext only allows local paths', () => {
  expect(safeNext('/checkout?x=1')).toBe('/checkout?x=1')
  expect(safeNext('//evil.com')).toBe('/home')
  expect(safeNext('https://evil.com')).toBe('/home')
  expect(safeNext('/\\evil.com')).toBe('/home')
  expect(safeNext(null)).toBe('/home')
  expect(safeNext(undefined)).toBe('/home')
})
