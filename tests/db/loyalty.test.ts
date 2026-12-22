import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { anon, as, balance, codeOf, newMember, newStaff, one, phone, rpc, server, sql } from './helpers'

const give = (id: string, points: number, at: string) =>
  sql("insert into public.points_ledger (member_id, kind, points, source_key, created_at) values ($1, 'adjust', $2, $3, $4)", [id, points, randomUUID(), at])
const receiptNo = () => 'T-' + randomUUID().slice(0, 8).toUpperCase()
const latte = async (cost: number | null, outlet = 'gmp') => {
  const id = (await sql("select id from public.products where name = 'Latte'"))[0].id as number
  await sql('update public.outlet_products set ingredient_cost = $1, available = true where outlet_id = $2 and product_id = $3', [cost, outlet, id])
  return id
}

test('ensure_member creates the code and the welcome points once', async () => {
  const m = await newMember()
  expect(m.code).toMatch(/^EE-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/)
  const again = await one('ensure_member', { p_user: m.id, p_phone: m.phone, p_name: 'Someone Else', p_email: null, p_birthday: null })
  expect(again).toMatchObject({ code: m.code, name: 'Test Member' })
  expect(await balance(m.id)).toMatchObject({ balance: 50, lifetime: 50, stamps: 0 })
  expect(await codeOf(rpc('ensure_member', { p_user: randomUUID(), p_phone: m.phone, p_name: 'X', p_email: null, p_birthday: null }))).toBe('phone_taken')
})
test('points are spent oldest first and expire after six months', async () => {
  const m = await newMember({ points: 0 })
  await give(m.id, 100, '2026-01-10'); await give(m.id, 50, '2026-05-01'); await give(m.id, -120, '2026-06-01')
  expect(await balance(m.id, '2026-07-05')).toMatchObject({ balance: 30, next_expiry_at: new Date('2026-11-01T00:00:00Z'), next_expiry_points: 30, lifetime: 150 })
  expect(await balance(m.id, '2026-11-02')).toMatchObject({ balance: 0, next_expiry_at: null, next_expiry_points: 0, lifetime: 150 })
  const n = await newMember({ points: 0 })
  await give(n.id, 100, '2026-01-10')
  expect(await balance(n.id, '2026-07-09')).toMatchObject({ balance: 100 })
  expect(await balance(n.id, '2026-07-11')).toMatchObject({ balance: 0, lifetime: 100 })
})
test('changing the expiry rule does not shorten points that were already earned', async () => {
  const m = await newMember({ points: 40 })
  await sql('update public.settings set points_expiry_months = 1')
  try {
    expect(await balance(m.id, new Date(Date.now() + 90 * 86400_000).toISOString())).toMatchObject({ balance: 40 })
  } finally { await sql('update public.settings set points_expiry_months = 6') }
})
test('member_balance is private to the member and the server', async () => {
  const a = await newMember(), b = await newMember()
  expect((await rpc('member_balance', { p_member: a.id }, a.who))[0].balance).toBe(50)
  expect(await codeOf(rpc('member_balance', { p_member: a.id }, b.who))).toBe('forbidden')
  expect(await codeOf(rpc('member_balance', { p_member: a.id }, anon))).toMatch(/permission denied/)
})
test('save_receipt gives points and stamps once per receipt', async () => {
  const m = await newMember({ points: 0 }), other = await newMember(), s = await newStaff('staff', ['gmp']), tri = await newStaff('staff', ['tri']), no = receiptNo()
  const save = (o: object = {}) => rpc('save_receipt', { p_actor: s.id, p_member: m.id, p_outlet: 'gmp', p_receipt_no: no, p_amount: 45000, p_drinks: 2, ...o })
  expect((await save())[0]).toMatchObject({ points: 4, drinks: 2, receipt_no: no })
  expect(await balance(m.id)).toMatchObject({ balance: 4, stamps: 2 })
  expect(await codeOf(save())).toBe('receipt_used')
  expect(await codeOf(save({ p_member: other.id }))).toBe('receipt_used')
  expect(await codeOf(save({ p_actor: tri.id, p_receipt_no: receiptNo() }))).toBe('forbidden')
  expect(await codeOf(save({ p_receipt_no: 'ab 1' }))).toBe('invalid_receipt')
  expect(await codeOf(save({ p_receipt_no: receiptNo(), p_drinks: 11 }))).toBe('invalid_drinks')
  expect(await codeOf(save({ p_receipt_no: receiptNo(), p_drinks: null }))).toBe('invalid_drinks')
  expect(await codeOf(save({ p_receipt_no: receiptNo(), p_amount: 50000001 }))).toBe('invalid_amount')
  expect(await codeOf(save({ p_receipt_no: receiptNo(), p_amount: 9000, p_drinks: 0 }))).toBe('nothing_to_save')
  expect(await codeOf(save({ p_receipt_no: receiptNo(), p_member: randomUUID() }))).toBe('not_found')
  expect(await balance(m.id)).toMatchObject({ balance: 4, stamps: 2 })
})
test('the same receipt sent twice at once counts once', async () => {
  const m = await newMember({ points: 0 }), s = await newStaff('staff', ['gmp']), no = receiptNo()
  const r = await Promise.all([1, 2, 3].map(() => codeOf(rpc('save_receipt', { p_actor: s.id, p_member: m.id, p_outlet: 'gmp', p_receipt_no: no, p_amount: 45000, p_drinks: 1 }))))
  expect(r.sort()).toEqual(['ok', 'receipt_used', 'receipt_used'])
  expect(await balance(m.id)).toMatchObject({ balance: 4, stamps: 1 })
})
test('ten stamps buy one free drink and the rest carry over', async () => {
  const m = await newMember(), s = await newStaff('staff', ['gmp'])
  const stamp = (n: number) => rpc('save_receipt', { p_actor: s.id, p_member: m.id, p_outlet: 'gmp', p_receipt_no: receiptNo(), p_amount: 0, p_drinks: n })
  const redeem = (actor = s.id) => codeOf(rpc('redeem_free_drink', { p_actor: actor, p_member: m.id, p_outlet: 'gmp' }))
  await stamp(9)
  expect(await redeem()).toBe('not_enough_stamps')
  await stamp(3)
  expect(await redeem((await newStaff('staff', ['tri'])).id)).toBe('forbidden')
  expect((await Promise.all([redeem(), redeem()])).sort()).toEqual(['not_enough_stamps', 'ok'])
  expect((await balance(m.id)).stamps).toBe(2)
})
test('redeeming points at the counter', async () => {
  const product = await latte(13500), s = await newStaff('staff', ['gmp']), tri = await newStaff('staff', ['tri'])
  const ask = (member: string, o: object = {}) => rpc('request_counter_redemption', { p_member: member, p_outlet: 'gmp', p_product: product, ...o })
  const confirm = (id: string, actor = s.id) => codeOf(rpc('confirm_counter_redemption', { p_actor: actor, p_request: id }))
  expect(await codeOf(ask((await newMember({ points: 40 })).id))).toBe('insufficient_points')
  const m = await newMember({ points: 50 })
  const first = (await ask(m.id))[0], r = (await ask(m.id))[0]
  expect(r).toMatchObject({ points: 45, status: 'requested' })
  expect(await balance(m.id)).toMatchObject({ balance: 50 })
  expect(await confirm(first.id)).toBe('not_found') // only the latest QR works
  expect(await confirm(r.id, tri.id)).toBe('forbidden')
  expect((await Promise.all([confirm(r.id), confirm(r.id)])).sort()).toEqual(['already_confirmed', 'ok'])
  expect(await balance(m.id)).toMatchObject({ balance: 5 })
  await latte(null)
  expect(await codeOf(ask(m.id))).toBe('not_redeemable')
  await latte(13500)
  await sql("update public.outlet_products set available = false where outlet_id = 'gmp' and product_id = $1", [product])
  expect(await codeOf(ask(m.id))).toBe('not_redeemable')
  await latte(13500)
  const old = (await ask((await newMember({ points: 60 })).id))[0]
  await sql("update public.counter_redemptions set requested_at = now() - interval '2 days' where id = $1", [old.id])
  expect(await confirm(old.id)).toBe('request_expired')
})
test('the points price is rounded, never below one', async () => {
  const price = async (cost: number) => (await rpc('request_counter_redemption', { p_member: (await newMember()).id, p_outlet: 'gmp', p_product: await latte(cost) }))[0].points
  expect(await price(10900)).toBe(36) // 36.33
  expect(await price(10950)).toBe(37) // 36.5
  expect(await price(100)).toBe(1)
})
test('the birthday bonus: once a year, in the birthday month, on Jakarta time', async () => {
  const claim = (id: string, at: string) => codeOf(rpc('claim_birthday', { p_member: id, p_at: at }))
  const m = await newMember({ birthday: '1990-12-03', points: 0 })
  expect(await claim(m.id, '2026-11-30T16:59:00Z')).toBe('not_birthday_month') // 23:59 on 30 Nov
  expect(await claim(m.id, '2026-11-30T17:30:00Z')).toBe('ok') // 00:30 on 1 Dec
  expect(await claim(m.id, '2026-12-16')).toBe('already_claimed')
  expect(await claim(m.id, '2027-12-16')).toBe('ok')
  expect(await balance(m.id, '2027-12-17')).toMatchObject({ balance: 50, lifetime: 100 })
  expect(await claim((await newMember({ birthday: '1990-03-03' })).id, '2026-12-16')).toBe('not_birthday_month')
  expect(await claim((await newMember()).id, '2026-12-16')).toBe('not_birthday_month')
})
test('adjust_points: admin only, with a reason, never below zero', async () => {
  const m = await newMember(), ad = await newStaff('admin'), s = await newStaff('staff', ['gmp'])
  const adjust = (points: number, note: string | null = 'Goodwill', actor = ad.id) => codeOf(rpc('adjust_points', { p_actor: actor, p_member: m.id, p_points: points, p_note: note }))
  expect(await adjust(10, 'x', s.id)).toBe('forbidden')
  expect(await adjust(10, ' ')).toBe('note_required')
  expect(await adjust(0)).toBe('invalid_amount')
  expect(await adjust(-60)).toBe('insufficient_points')
  expect(await adjust(10)).toBe('ok')
  expect(await adjust(-60)).toBe('ok')
  expect(await balance(m.id)).toMatchObject({ balance: 0, lifetime: 60 })
})
test('the ledger is written by the functions only, even for the server key', async () => {
  const m = await newMember()
  expect(await codeOf(as(server, "insert into public.points_ledger (member_id, kind, points, source_key) values ($1, 'adjust', 999, 'x')", [m.id]))).toMatch(/permission denied/)
  expect(await codeOf(as(server, 'update public.points_ledger set points = 999 where member_id = $1', [m.id]))).toMatch(/permission denied/)
  expect(await codeOf(rpc('adjust_points', { p_actor: m.id, p_member: m.id, p_points: 999, p_note: 'x' }, m.who))).toMatch(/permission denied/)
})
test('a member may use a new phone number after the old account was erased', async () => {
  const m = await newMember({ birthday: '1990-12-03' })
  await rpc('anonymize_member', { p_member: m.id })
  expect((await sql('select name, email, phone, birthday from public.members where user_id = $1', [m.id]))[0]).toEqual({ name: '', email: null, phone: null, birthday: null })
  expect(await sql('select id from auth.users where id = $1', [m.id])).toEqual([])
  expect(await sql('select points from public.points_ledger where member_id = $1', [m.id])).toEqual([{ points: 50 }])
  expect(await codeOf(rpc('ensure_member', { p_user: randomUUID(), p_phone: m.phone, p_name: 'Back again', p_email: null, p_birthday: null }))).toBe('ok')
  expect(phone()).toMatch(/^\+628\d{10}$/)
})
