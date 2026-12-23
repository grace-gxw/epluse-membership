import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://api.test' })
import { accountChanges, api, uploads } from './api'
import { anon, balance, newMember, newStaff, one, sql, type Who } from './helpers'

// The back office through its real server actions: who may do what, and what then stands in the database.
let me: Who = anon
vi.mock('@/lib/supabase/admin', async () => ({ supabaseAdmin: (await import('./api')).api() }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => api(me) }))
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error('redirect ' + to) }, notFound: () => { throw new Error('not found') } }))
import * as orders from '@/app/(staff)/staff/orders/actions'
import * as stamp from '@/app/(staff)/staff/stamp/actions'
import * as catalogue from '@/app/(office)/office/catalogue/actions'
import * as promos from '@/app/(office)/office/promos/actions'
import { refundOrder } from '@/app/(office)/office/orders/actions'
import * as settings from '@/app/(office)/office/settings/actions'
import { loadMenuPage } from '@/lib/menu-data'
import * as data from '@/lib/office-data'
import { redemptionQr } from '@/lib/qr'

const gmp = await newStaff('staff', ['gmp']), boss = await newStaff('admin')
const as = (w: { who: Who }) => { me = w.who }
const ok = { ok: true }, no = (error: string) => ({ ok: false, error })
const LATTE = 2003, AMERICANO = 2002
const placed = async (outlet = 'gmp', o: Record<string, unknown> = {}) => {
  const m = await newMember({ points: 0 })
  const r = await one('create_order', { p: { member_id: m.id, outlet_id: outlet, idempotency_key: randomUUID(), service: 'dine_in', pickup_name: 'Ann', pickup_phone: '+6281234567890', pickup_at: null, payment_method: 'counter',
    subtotal: 87000, member_discount: 0, promo_id: null, promo_name: null, promo_discount: 0, fee: 0, total: 87000, points_used: 0,
    items: [{ product_id: LATTE, name: 'Latte', qty: 1, unit_price: 87000, options: [], note: 'less foam', is_free: false, points_cost: 0 }], ...o } })
  return { m, id: r.id as string, ref: r.ref as string }
}
beforeEach(() => { me = anon })

test('every action and every read is refused without the right account', async () => {
  const id = randomUUID(), member = await newMember()
  const forStaff: (() => Promise<unknown>)[] = [() => orders.setStatus(id, 'confirmed'), () => orders.setAvailability('gmp', [LATTE], false), () => stamp.findMember('gmp', 'x'), () => stamp.saveReceipt({}),
    () => stamp.redeemFreeDrink(id, 'gmp'), () => stamp.confirmRedemption(id), () => data.loadBoard('gmp'), () => data.loadOutletHistory('gmp'), () => data.loadStock('gmp'), () => data.loadNew('gmp')]
  const forBoss: (() => Promise<unknown>)[] = [() => refundOrder(id), () => catalogue.setItemsAvailable('gmp', [LATTE], false), () => catalogue.saveProduct({}), () => catalogue.setPrice(['gmp'], [LATTE], 1), () => catalogue.setCost(['gmp'], [LATTE], 1), () => catalogue.archiveProducts([LATTE], true),
    () => catalogue.moveProducts([LATTE], 1), () => catalogue.uploadPhoto(LATTE, new FormData()), () => catalogue.importProducts(''), () => catalogue.addCategory('X'), () => catalogue.renameCategory(1, 'X'),
    () => catalogue.moveCategory(1), () => catalogue.hideCategory(1, true), () => catalogue.deleteCategory(1), () => promos.savePromo({}), () => promos.setPromoActive(1, false), () => promos.uploadBanner(new FormData()), () => settings.saveSettings({}),
    () => settings.saveHours('gmp', {}), () => settings.createStaff({}), () => settings.updateStaff(id, {}), () => settings.setStaffActive(id, false), () => settings.setStaffPassword(id, 'a-long-password'), () => data.loadAllOrders({ outlet: null, show: 'all' }), () => data.loadCatalogue('gmp'),
    () => data.loadProduct(LATTE, 'gmp'), () => data.loadPromos(), () => data.loadSettings(), () => data.loadInsights(null, '30d')]
  for (const [list, login] of [[forStaff, 'redirect /staff/login'], [forBoss, 'redirect /office/login']] as const) for (const f of list) {
    me = anon; await expect(f(), String(f)).rejects.toThrow(login)
    me = member.who; await expect(f(), String(f)).rejects.toThrow(login)
  }
  as(gmp); for (const f of forBoss) await expect(f(), String(f)).rejects.toThrow('not found')
  await sql('update staff set active = false where user_id = $1', [gmp.id])
  for (const f of forStaff) await expect(f(), String(f)).rejects.toThrow('redirect /staff/login')
  await sql('update staff set active = true where user_id = $1', [gmp.id])
})

describe('orders', () => {
  test('the board shows this outlet, with what staff need to make and call the order', async () => {
    const a = await placed(), b = await placed('tri'); as(gmp)
    const board = await data.loadBoard('gmp')
    expect(board.orders.map((o) => o.ref)).toContain(a.ref)
    expect(board.orders.find((o) => o.id === a.id)).toMatchObject({ status: 'received', service: 'dine_in', pickupPhone: '+6281234567890', items: [{ name: 'Latte', note: 'less foam' }] })
    expect(board.orders.find((o) => o.id === b.id)).toBeUndefined()
    await expect(data.loadBoard('tri')).rejects.toThrow('not found')
    expect(await orders.setStatus(b.id, 'confirmed')).toEqual(no('forbidden'))
    expect(await data.loadNew('gmp')).toContainEqual({ id: a.id, ref: a.ref, name: 'Ann' })
    await expect(data.loadNew('tri')).rejects.toThrow('not found')
    await orders.setStatus(a.id, 'confirmed')
    expect((await data.loadNew('gmp')).map((o) => o.id)).not.toContain(a.id)
    expect(await orders.setStatus(a.id, 'confirmed')).toEqual(no('invalid_transition')) // another tablet was first
  })
  test('from received to collected: points arrive, history shows it; a refund is for management', async () => {
    const o = await placed(); as(gmp)
    for (const to of ['confirmed', 'preparing', 'ready']) expect(await orders.setStatus(o.id, to)).toEqual(ok)
    expect(await orders.setStatus(o.id, 'completed', '/ ?')).toEqual(no('invalid_receipt')) // not silently without a receipt
    expect(await orders.setStatus(o.id, 'completed', ' gmp-77 1 ')).toEqual(ok)
    expect(await balance(o.m.id)).toMatchObject({ balance: 8 })
    expect(await sql('select receipt_no from receipts where order_id = $1', [o.id])).toEqual([{ receipt_no: 'GMP-771' }])
    expect((await data.loadOutletHistory('gmp')).find((x) => x.id === o.id)).toMatchObject({ status: 'completed' })
    expect(await orders.setStatus(o.id, 'refunded')).toEqual(no('forbidden'))
    as(boss); expect(await orders.setStatus(o.id, 'refunded')).toEqual(ok)
    expect(await orders.setStatus(o.id, 'nonsense')).toEqual(no('bad_request'))
  })
  test('management sees all outlets, page by page, and what still has to be paid back', async () => {
    const paid = await placed('sem', { payment_method: 'gateway' })
    await one('apply_payment', { p_payment: (await sql('select id from payments where order_id = $1', [paid.id]))[0].id, p_status: 'paid', p_amount: 87000, p_transaction_id: 't', p_payment_type: 'qris', p_raw: {} })
    as(boss); await orders.setStatus(paid.id, 'cancelled')
    const due = await data.loadAllOrders({ outlet: null, show: 'refund_due' })
    expect(due).toMatchObject({ refundDue: 1, orders: [{ id: paid.id, refundDue: true, outlet: { id: 'sem' }, midtransId: (await sql('select id from payments where order_id = $1', [paid.id]))[0].id }] })
    expect((await data.loadAllOrders({ outlet: 'gmp', show: 'refund_due' }))).toEqual({ orders: [], refundDue: 0 }) // the number belongs to the list below it
    const all = await data.loadAllOrders({ outlet: null, show: 'all', size: 2 })
    expect(all.orders).toHaveLength(2)
    const next = await data.loadAllOrders({ outlet: null, show: 'all', size: 2, before: all.orders[1].createdAt })
    expect(next.orders.length).toBeGreaterThan(0)
    expect(next.orders.map((o) => o.id)).not.toContain(all.orders[1].id)
  })
  test('sold out: own outlet only, and it shows on the board', async () => {
    as(gmp)
    expect(await orders.setAvailability('gmp', [LATTE], false)).toEqual(ok)
    expect((await data.loadBoard('gmp')).soldOut).toEqual([{ id: LATTE, name: 'Latte' }])
    expect((await data.loadStock('gmp')).find((s) => s.id === LATTE)).toMatchObject({ name: 'Latte', available: false })
    await expect(orders.setAvailability('tri', [LATTE], false)).rejects.toThrow('not found')
    expect(await orders.setAvailability('gmp', [LATTE], true)).toEqual(ok)
    expect(JSON.stringify(await data.loadStock('gmp'))).not.toMatch(/price|cost/i)
  })
})

test('something typed wrong gets an answer, not a crash', async () => {
  as(boss); const bad = no('bad_request')
  for (const name of ['', '   ', 'x'.repeat(61)]) { expect(await catalogue.addCategory(name)).toEqual(bad); expect(await catalogue.renameCategory(1, name)).toEqual(bad) }
  for (const n of [-1, 1.5, NaN, 1e12]) { expect(await catalogue.setPrice(['gmp'], [LATTE], n)).toEqual(bad); expect(await catalogue.setCost(['gmp'], [LATTE], n)).toEqual(bad) }
  expect(await catalogue.importProducts('x'.repeat(200_001))).toEqual(bad)
  expect(await stamp.findMember('gmp', 'x'.repeat(300))).toEqual(no('not_found'))
})

describe('stamp desk', () => {
  test('scan or type a card, save a receipt once, redeem a free drink', async () => {
    const m = await newMember({ points: 0 }); as(gmp)
    expect(await stamp.findMember('gmp', 'EECARD1:' + m.code)).toMatchObject({ ok: true, member: { id: m.id, name: 'Test Member', code: m.code, stamps: 0, stampGoal: 10, balance: 0, tier: 'Bronze' }, request: null })
    const receipt = { outlet: 'gmp', memberId: m.id, receiptNo: ' gmp 88/120 ', amount: 145000, drinks: 10 }
    expect(await stamp.saveReceipt(receipt)).toEqual({ ok: true, points: 14, stamps: 10 })
    expect(await stamp.saveReceipt(receipt)).toEqual(no('receipt_used'))
    expect(await stamp.saveReceipt({ ...receipt, amount: '145000' })).toEqual(no('bad_request'))
    expect(await stamp.redeemFreeDrink(m.id, 'gmp')).toEqual(ok)
    expect(await stamp.redeemFreeDrink(m.id, 'gmp')).toEqual(no('not_enough_stamps'))
    expect(await stamp.findMember('gmp', '  ' + m.code.toLowerCase() + ' ')).toMatchObject({ ok: true, member: { stamps: 0, balance: 14, history: [{ kind: 'redeem', stamps: -10 }, { kind: 'receipt_earn', points: 14, stamps: 10, receiptNo: 'GMP88120' }] } })
    for (const typed of [m.phone, '0' + m.phone.slice(3), m.code.replaceAll('-', '')]) expect(await stamp.findMember('gmp', typed), typed).toMatchObject({ ok: true, member: { id: m.id } })
    expect(await stamp.findMember('gmp', 'EE-0000-0000')).toEqual(no('not_found'))
    expect(await stamp.findMember('gmp', '0899 0000 0000')).toEqual(no('not_found'))
    await expect(stamp.findMember('tri', m.code)).rejects.toThrow('not found')
  })
  test('a redemption code: shown first, taken once, only at its outlet', async () => {
    await sql("update outlet_products set ingredient_cost = 13500 where product_id = $1 and outlet_id in ('gmp', 'tri')", [LATTE])
    const m = await newMember({ points: 100 }), ask = async (outlet: string) => (await one('request_counter_redemption', { p_member: m.id, p_outlet: outlet, p_product: LATTE })).id as string
    as(gmp)
    const tri = await ask('tri')
    expect(await stamp.findMember('gmp', redemptionQr(m.code, tri))).toMatchObject({ ok: true, request: { outlet: { id: 'tri' } } })
    expect(await stamp.confirmRedemption(tri)).toEqual(no('forbidden'))
    const id = await ask('gmp')
    const open = { id, item: 'Latte', points: 45, price: expect.any(Number), image: expect.any(String), status: 'requested', expired: false, soldOut: false }
    expect(await stamp.findMember('gmp', redemptionQr(m.code, id))).toMatchObject({ ok: true, asked: true, member: { balance: 100 }, request: open })
    // Without a camera the member's code is enough: what they asked for comes along, but nobody is asked to hand it out yet.
    expect(await stamp.findMember('gmp', m.code)).toMatchObject({ ok: true, asked: false, request: open })
    // The code of before is gone since the member picked again.
    expect(await stamp.findMember('gmp', redemptionQr(m.code, tri))).toMatchObject({ ok: true, asked: true, request: null })
    await orders.setAvailability('gmp', [LATTE], false)
    expect(await stamp.findMember('gmp', redemptionQr(m.code, id))).toMatchObject({ request: { soldOut: true } })
    await orders.setAvailability('gmp', [LATTE], true)
    expect(await stamp.confirmRedemption(id)).toEqual(ok)
    expect(await stamp.confirmRedemption(id)).toEqual(no('already_confirmed'))
    expect(await stamp.findMember('gmp', redemptionQr(m.code, id))).toMatchObject({ asked: true, request: { status: 'confirmed' } })
    expect(await stamp.findMember('gmp', m.code)).toMatchObject({ asked: false, request: null })
    expect(await balance(m.id)).toMatchObject({ balance: 55 })
    // A code of someone else on this card, or an old one.
    expect(await stamp.findMember('gmp', redemptionQr((await newMember()).code, id))).toMatchObject({ ok: true, asked: true, request: null })
    expect(await stamp.findMember('gmp', redemptionQr(m.code, 'not-a-uuid'))).toMatchObject({ ok: true, asked: true, request: null })
    const old = await ask('gmp')
    await sql("update counter_redemptions set requested_at = now() - interval '25 hours' where id = $1", [old])
    expect(await stamp.findMember('gmp', redemptionQr(m.code, old))).toMatchObject({ asked: true, request: { expired: true } })
    expect(await stamp.findMember('gmp', m.code)).toMatchObject({ asked: false, request: null })
    expect(await stamp.confirmRedemption(old)).toEqual(no('request_expired'))
  })
})

describe('catalogue', () => {
  const item = { name: 'Ube Latte', categoryId: 1, kind: 'drink', price: 45000, description: 'Purple.', sku: '', prepMinutes: 5, drinkProfile: { temps: 'both', sugar: true, ice: true, milk: true }, options: [], pairId: null, photoChecked: true }
  test('a new item goes to every outlet; price and cost per outlet, with history', async () => {
    as(boss)
    const r = await catalogue.saveProduct(item)
    if (!r.ok) throw new Error(r.error)
    expect(await catalogue.saveProduct(item)).toEqual(no('name_taken'))
    expect(await catalogue.saveProduct({ ...item, name: '' })).toEqual(no('bad_request'))
    expect(await catalogue.setPrice(['gmp', 'tri'], [r.id], 47000)).toEqual(ok)
    expect(await catalogue.setCost(['gmp'], [r.id], 13500)).toEqual(ok)
    const c = await data.loadCatalogue('gmp')
    expect(c.products.find((p) => p.id === r.id)).toMatchObject({ name: 'Ube Latte', price: 47000, available: true, cost: 13500, points: 45, archived: false, photoChecked: true })
    expect((await data.loadCatalogue('sem')).products.find((p) => p.id === r.id)).toMatchObject({ price: 45000, cost: null, points: null })
    expect(await data.loadProduct(r.id, 'gmp')).toMatchObject({ units: 0, revenue: 0, prices: [{ from: 45000, to: 47000, by: 'Test Staff' }] })
    expect(await catalogue.archiveProducts([r.id], true)).toEqual(ok)
    expect((await data.loadCatalogue('gmp')).products.find((p) => p.id === r.id)).toMatchObject({ archived: true })
  })
  test('a photo: the bytes decide, not the name', async () => {
    as(boss); uploads.length = 0
    const form = (bytes: number[] | Uint8Array, type = 'image/png') => { const f = new FormData(); f.set('file', new File([new Uint8Array(bytes)], 'x.png', { type })); return f }
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]
    const r = await catalogue.uploadPhoto(AMERICANO, form(png))
    expect(r).toMatchObject({ ok: true, url: expect.stringMatching(/^http:\/\/api\.test\/storage\/v1\/object\/public\/products\/items\/2002-[0-9a-f-]+\.png$/) })
    expect(uploads).toMatchObject([{ type: 'image/png', bytes: 12 }])
    expect((await sql('select image_path, photo_checked from products where id = $1', [AMERICANO]))[0]).toEqual({ image_path: r.ok ? r.url : '', photo_checked: false })
    expect(await catalogue.uploadPhoto(AMERICANO, form([...'<svg onload=alert(1)>'].map((c) => c.charCodeAt(0))))).toEqual(no('bad_file'))
    const big = new Uint8Array(2 * 1024 * 1024 + 1); big.set(png)
    expect(await catalogue.uploadPhoto(AMERICANO, form(big))).toEqual(no('bad_file'))
    expect(await catalogue.uploadPhoto(AMERICANO, new FormData())).toEqual(no('bad_file'))
    expect(uploads).toHaveLength(1)
  })
  test('import: updates and creates, reports bad lines, all or nothing', async () => {
    as(boss)
    expect(await catalogue.importProducts('Coffee; latte; 43\nNew Things; Yuzu Soda; 38\nbroken\nCoffee; Latte; 99')).toEqual({ ok: true, created: 1, updated: 1, errors: [{ line: 3, why: 'name' }, { line: 4, why: 'twice' }] })
    expect(await sql('select distinct price from outlet_products where product_id = $1', [LATTE])).toEqual([{ price: 43000 }])
    expect((await data.loadCatalogue('gmp')).categories.map((c) => c.name)).toContain('New Things')
    expect(await catalogue.importProducts('nothing here')).toEqual({ ok: true, created: 0, updated: 0, errors: [{ line: 1, why: 'name' }] })
  })
  test('categories: add, rename, move, and delete only when empty', async () => {
    as(boss)
    expect(await catalogue.addCategory(' Seasonal ')).toEqual(ok)
    expect(await catalogue.addCategory('seasonal')).toEqual(no('name_taken'))
    const cats = async () => (await data.loadCatalogue('gmp')).categories
    const c = (await cats()).at(-1)!
    expect(c).toMatchObject({ name: 'Seasonal', items: 0, hidden: false })
    expect((await cats()).find((x) => x.name === 'Desserts')).toMatchObject({ hidden: true })
    expect(await catalogue.renameCategory(c.id, 'Holiday')).toEqual(ok)
    expect(await catalogue.moveCategory(c.id)).toEqual(ok)
    expect((await cats()).at(-2)).toMatchObject({ id: c.id, name: 'Holiday' })
    expect(await catalogue.moveCategory((await cats())[0].id)).toEqual(ok) // already first
    expect(await catalogue.moveProducts([LATTE], c.id)).toEqual(ok)
    expect(await catalogue.deleteCategory(c.id)).toEqual(no('category_not_empty'))
    const onMenu = async () => (await loadMenuPage('gmp'))!.menu.categories.map((x) => x.name)
    expect(await onMenu()).toContain('Holiday')
    expect(await catalogue.hideCategory(c.id, true)).toEqual(ok)
    expect(await onMenu()).not.toContain('Holiday')
    expect(await catalogue.hideCategory(c.id, false)).toEqual(ok)
    expect(await onMenu()).toContain('Holiday')
    await catalogue.moveProducts([LATTE], 1)
    expect(await catalogue.deleteCategory(c.id)).toEqual(ok)
    expect((await cats()).map((x) => x.id)).not.toContain(c.id)
  })
})

test('promos: make, change, pause, banner', async () => {
  as(boss)
  const p = { name: 'Imlek', title: 'Lunar New Year', type: 'percent', value: 15, buy: null, get: null, productIds: [], outlet: 'gmp', from: '2027-02-01', to: '2027-02-10', active: true, app: true, web: false, banner: null }
  const r = await promos.savePromo(p)
  if (!r.ok) throw new Error(r.error)
  expect(await promos.savePromo({ ...p, value: 200 })).toEqual(no('bad_request'))
  expect(await promos.savePromo({ ...p, id: r.id, type: 'buy_x_get_y', value: null, buy: 2, get: 1, productIds: [LATTE] })).toEqual({ ok: true, id: r.id })
  expect(await promos.savePromo({ ...p, id: 9999 })).toEqual(no('not_found'))
  expect(await promos.setPromoActive(r.id, false)).toEqual(ok)
  expect((await data.loadPromos()).find((x) => x.id === r.id)).toMatchObject({ name: 'Imlek', type: 'buy_x_get_y', value: null, buy_qty: 2, get_qty: 1, product_ids: [LATTE], outlet_id: 'gmp', active: false, show_on_web: false })
  const f = new FormData(); f.set('file', new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'b.jpg'))
  const b = await promos.uploadBanner(f)
  expect(b).toMatchObject({ ok: true, url: expect.stringMatching(/\/products\/promos\/[0-9a-f-]+\.jpg$/) })
  expect(await promos.savePromo({ ...p, id: r.id, banner: b.ok ? b.url : '' })).toEqual({ ok: true, id: r.id })
})

describe('settings', () => {
  test('rules and opening hours', async () => {
    as(boss)
    const s = await data.loadSettings()
    expect(await settings.saveSettings({ ...s.rules, earn_rate: 20000, tiers: [['Bean', 0], ['Roast', 500]] })).toEqual(ok)
    expect((await data.loadSettings()).rules).toMatchObject({ earn_rate: 20000, tiers: [['Bean', 0], ['Roast', 500]] })
    expect(await settings.saveSettings({ ...s.rules, earn_rate: 0 })).toEqual(no('bad_request'))
    await settings.saveSettings(s.rules)
    expect(await settings.saveHours('gmp', { openTime: '08:00', closeTime: '22:00', slotMinutes: 15, leadMinutes: 25 })).toEqual(ok)
    expect((await data.loadSettings()).outlets.find((o) => o.id === 'gmp')).toMatchObject({ openTime: '08:00', closeTime: '22:00', leadMinutes: 25 })
    await settings.saveHours('gmp', { openTime: null, closeTime: null, slotMinutes: 15, leadMinutes: 20 })
  })
  test('accounts: create, move to other outlets, switch off and on', async () => {
    as(boss); accountChanges.length = 0
    const email = randomUUID() + '@example.com', ayu = { name: 'Ayu', email, password: 'a-long-password', role: 'staff', outlets: ['tri'] }
    expect(await settings.createStaff(ayu)).toEqual(ok)
    expect(await settings.createStaff(ayu)).toEqual(no('email_taken'))
    const find = async () => (await data.loadSettings()).team.find((t) => t.email === email)!
    const a = await find()
    expect(a).toMatchObject({ name: 'Ayu', role: 'staff', active: true, outlets: ['tri'] })
    expect(await settings.updateStaff(a.id, { name: 'Ayu L', role: 'staff', outlets: ['sem', 'moi'] })).toEqual(ok)
    expect((await find()).outlets.sort()).toEqual(['moi', 'sem'])
    expect(await settings.updateStaff(a.id, { name: 'Ayu L', role: 'staff', outlets: [] })).toEqual(no('bad_request'))
    expect(await settings.setStaffActive(a.id, false)).toEqual(ok)
    me = { role: 'authenticated', uid: a.id }
    await expect(data.loadBoard('sem')).rejects.toThrow('redirect /staff/login')
    as(boss)
    expect(await settings.setStaffActive(a.id, true)).toEqual(ok)
    expect(accountChanges).toMatchObject([{ id: a.id, change: { ban_duration: '876000h' } }, { id: a.id, change: { ban_duration: 'none' } }])
    expect(await settings.setStaffActive(boss.id, false)).toEqual(no('own_account'))
    expect(await settings.updateStaff(boss.id, { name: 'Boss', role: 'staff', outlets: ['gmp'] })).toEqual(no('own_account'))
    expect(await settings.updateStaff(randomUUID(), { name: 'Ghost', role: 'admin', outlets: [] })).toEqual(no('not_found'))
  })
  test('a new password: for staff accounts only, and only from management', async () => {
    const dewi = await newStaff('staff', ['gmp']), member = await newMember(), fresh = 'kopi-susu-gula-aren'
    accountChanges.length = 0
    as(gmp); await expect(settings.setStaffPassword(dewi.id, fresh)).rejects.toThrow('not found')
    await expect(settings.setStaffPassword(gmp.id, fresh)).rejects.toThrow('not found') // not even their own
    as(boss)
    for (const bad of ['', 'x'.repeat(11), 'x'.repeat(73), 123456789012]) expect(await settings.setStaffPassword(dewi.id, bad as string)).toEqual(no('bad_password'))
    expect(await settings.setStaffPassword(member.id, fresh)).toEqual(no('not_found')) // a customer signs in with their phone
    expect(accountChanges).toEqual([])
    expect(await settings.setStaffPassword(dewi.id, fresh)).toEqual(ok)
    expect(accountChanges).toEqual([{ id: dewi.id, change: { password: fresh } }])
    expect(JSON.stringify(await data.loadSettings())).not.toMatch(/password|kopi-susu/i)
  })
})

test('insights for the last days, one outlet or all', async () => {
  as(gmp); const o = await placed(); for (const to of ['confirmed', 'preparing', 'ready', 'completed']) await orders.setStatus(o.id, to)
  as(boss)
  const r = await data.loadInsights('gmp', '7d')
  expect(r.daily).toHaveLength(7)
  expect(r.online.sales).toBeGreaterThanOrEqual(87000)
  expect((await data.loadInsights('moi', '30d')).online).toMatchObject({ sales: 0, orders: 0 })
  expect((await data.loadInsights(null, 'all')).online.orders).toBeGreaterThanOrEqual(r.online.orders)
})
