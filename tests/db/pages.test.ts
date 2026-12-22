import { expect, test, vi } from 'vitest'
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://api.test' })
import { api } from './api'
import { anon, newMember, sql, type Who } from './helpers'

// The public pages read from the database what they read from the seed files without one.
let me: Who = anon
vi.mock('@/lib/supabase/admin', async () => ({ supabaseAdmin: (await import('./api')).api() }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: async () => api(me) }))
import { bagContext } from '@/app/(site)/bag/actions'
import { fileCategories, fileOutlets, fileOutletProducts, fileProducts, filePromos } from '@/lib/file-data'
import { loadMenuPage } from '@/lib/menu-data'
import * as site from '@/lib/site-data'

test('a guest sees the seeded outlets, categories, items and prices', async () => {
  expect(await site.loadOutlets()).toEqual(fileOutlets())
  expect(await site.loadCategories()).toEqual(fileCategories())
  const by = <T extends { id: number }>(l: T[]) => [...l].sort((a, b) => a.id - b.id)
  expect(await site.loadProducts()).toEqual(by(fileProducts()))
  const prices = (l: { product_id: number; price: number }[]) => new Map(l.map((r) => [r.product_id, r.price]))
  expect(prices(await site.loadOutletPrices('gmp'))).toEqual(prices(fileOutletProducts('gmp')))
  expect(await site.loadPromoRows()).toEqual(filePromos())
  expect(await site.loadSiteSettings()).toMatchObject({ earnRate: 10000, stampGoal: 10, welcomePoints: 50, expiryMonths: 6 })
})
test('the menu page and the bag, for a guest and for a member', async () => {
  me = anon
  const page = (await loadMenuPage('gmp'))!
  expect(page.member).toBeNull()
  expect(page.menu.categories.flatMap((c) => c.items).length).toBeGreaterThan(30)
  expect(await loadMenuPage('nope')).toBeNull()
  me = (await newMember({ points: 70 })).who
  await sql("update outlet_products set ingredient_cost = 13500 where outlet_id = 'gmp' and product_id = 2003")
  expect(await loadMenuPage('gmp')).toMatchObject({ member: { balance: 70 }, pts: { 2003: 45 } })
  expect(await bagContext({ outlet: 'gmp', productIds: [2003] })).toMatchObject({ outlet: { id: 'gmp' }, member: { balance: 70 }, earnRate: 10000, fee: 0 })
})
test('banners: running first, then coming ones; paused or without a picture not at all', async () => {
  me = anon
  expect((await site.loadBanners('app', new Date('2026-12-22T03:00:00Z'))).map((b) => b.id)).toEqual([1, 2, 3])
  await sql("update promos set starts_on = '2027-01-05' where id = 1"); await sql("update promos set show_on_web = false where id = 3")
  expect((await site.loadBanners('web', new Date('2026-12-24T03:00:00Z'))).map((b) => b.id)).toEqual([2, 1])
  await sql('update promos set active = false where id = 2'); await sql('update promos set banner_path = null where id = 1')
  expect((await site.loadBanners('app', new Date('2026-12-24T03:00:00Z'))).map((b) => b.id)).toEqual([3])
})
test('the queue counts drinks being made now', async () => {
  me = anon
  expect(await site.loadQueue('gmp')).toBe(0)
})
