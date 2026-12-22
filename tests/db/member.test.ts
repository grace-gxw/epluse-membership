import { beforeEach, expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://api.test' })
import { api } from './api'
import { anon, newMember, newStaff, one, sql, type Who } from './helpers'

let me: Who = anon
vi.mock('@/lib/supabase/admin', async () => ({ supabaseAdmin: (await import('./api')).api() }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => api(me) }))
import { claimBirthday, requestRedemption, updateProfile } from '@/app/(site)/me/actions'
import { loadMe } from '@/lib/member-data'
import { getMember } from '@/lib/auth'

beforeEach(() => { me = anon })
const thisMonth = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(5, 7)
const otherMonth = () => String((Number(thisMonth()) % 12) + 1).padStart(2, '0')
const mine = async () => { const g = await getMember(); if (g.kind !== 'member') throw new Error(g.kind); return loadMe(g.member) }

test('without signing in nothing happens', async () => {
  expect(await claimBirthday()).toEqual({ ok: false, error: 'login' })
  expect(await requestRedemption('gmp', 2003)).toEqual({ ok: false, error: 'login' })
  expect(await updateProfile({ name: 'X Y', email: '', birthday: '' })).toEqual({ ok: false, error: 'login' })
})
test('profile: own name, email and birthday; never the phone or the code', async () => {
  const m = await newMember(), other = await newMember(); me = m.who
  expect(await updateProfile({ name: '  Ann Lee ', email: 'ann@example.com', birthday: '1995-02-28', phone: '+620000000000', code: 'X' })).toEqual({ ok: true })
  expect((await sql('select name, email, birthday, phone, code from members where user_id = $1', [m.id]))[0]).toEqual({ name: 'Ann Lee', email: 'ann@example.com', birthday: '1995-02-28', phone: m.phone, code: m.code })
  expect((await sql('select name from members where user_id = $1', [other.id]))[0].name).toBe('Test Member')
  expect(await updateProfile({ name: 'Ann Lee', email: '', birthday: '' })).toEqual({ ok: true })
  expect((await sql('select email, birthday from members where user_id = $1', [m.id]))[0]).toEqual({ email: null, birthday: null })
  for (const bad of [{ name: 'A' }, { email: 'no' }, { birthday: '1995-02-30' }, { birthday: '2999-01-01' }, { birthday: '1800-01-01' }])
    expect(await updateProfile({ name: 'Ann Lee', email: '', birthday: '', ...bad }), JSON.stringify(bad)).toEqual({ ok: false, error: 'bad_profile' })
})
test('birthday reward: offered in the month, once', async () => {
  const m = await newMember({ birthday: `1990-${thisMonth()}-05`, points: 0 }); me = m.who
  expect((await mine()).birthday).toBe('claimable')
  expect(await claimBirthday()).toEqual({ ok: true, points: 50 })
  expect(await claimBirthday()).toEqual({ ok: false, error: 'already_claimed' })
  expect(await mine()).toMatchObject({ birthday: 'claimed', points: { balance: 50 } })
  me = (await newMember({ birthday: `1990-${otherMonth()}-05` })).who
  expect((await mine()).birthday).toBe('later')
  me = (await newMember()).who
  expect((await mine()).birthday).toBe('unknown')
})
test('points, tier, stamps and history of this member only', async () => {
  const m = await newMember({ points: 310 }), other = await newMember({ points: 999 }), s = await newStaff('staff', ['gmp'])
  await one('save_receipt', { p_actor: s.id, p_member: m.id, p_outlet: 'gmp', p_receipt_no: 'ME-1', p_amount: 45000, p_drinks: 3 })
  await one('save_receipt', { p_actor: s.id, p_member: other.id, p_outlet: 'gmp', p_receipt_no: 'ME-2', p_amount: 45000, p_drinks: 1 })
  me = m.who
  const r = await mine()
  expect(r).toMatchObject({ points: { balance: 314, lifetime: 314, stamps: 3, stampGoal: 10, nextExpiryPoints: 314 }, tier: { name: 'Silver', next: { name: 'Gold', at: 800 } },
    history: [{ kind: 'receipt_earn', points: 4, outlet: 'E+E GMP', receiptNo: 'ME-1' }, { kind: 'adjust', points: 310 }], stampHistory: [{ kind: 'stamp', qty: 3, outlet: 'E+E GMP' }] })
  expect(r.points.nextExpiryAt).toBeTruthy()
})
test('redeeming at the counter: a request with its price, only with enough points', async () => {
  await sql("update outlet_products set ingredient_cost = 13500 where outlet_id = 'moi' and product_id = 2003")
  me = (await newMember({ points: 45 })).who
  expect(await requestRedemption('moi', 2003)).toEqual({ ok: true, requestId: expect.stringMatching(/^[0-9a-f-]{36}$/), points: 45 })
  expect(await requestRedemption('moi', 2002)).toEqual({ ok: false, error: 'not_redeemable' })
  await expect(requestRedemption('nope', 2003)).rejects.toThrow()
  me = (await newMember({ points: 44 })).who
  expect(await requestRedemption('moi', 2003)).toEqual({ ok: false, error: 'insufficient_points' })
})
