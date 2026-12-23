import { existsSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import type { CategoryRow, OutletProductRow, OutletRow, ProductRow } from '@/lib/file-data'
import type { Banner } from '@/lib/site-data'

vi.mock('@/lib/supabase/server', () => ({ supabaseServer: () => { throw new Error('supabase must not be used in file mode') } }))
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '') // read when the module loads

const web = await import('@/lib/web-data')
const at = (day: string) => new Date(`${day}T12:00:00+07:00`)

const outlet = (id: string, short: string): OutletRow => ({ id, name: 'E+E ' + id, short_name: short, city: 'Jakarta', sort: 1, open_time: null, close_time: null, slot_minutes: 15, lead_minutes: 20 })
const outlets = [outlet('gmp', 'Gajah Mada Plaza'), outlet('sem', 'Semanggi')]
const categories: CategoryRow[] = [{ id: 2, name: 'Tea', sort: 2, hidden: false }, { id: 1, name: 'Coffee', sort: 1, hidden: false }, { id: 3, name: 'Desserts', sort: 3, hidden: true }, { id: 4, name: 'Empty', sort: 4, hidden: false }]
const product = (id: number, name: string, category_id: number, o: Partial<ProductRow> = {}): ProductRow => ({ id, name, category_id, kind: 'drink', description: null, image_path: `/p/${id}.webp`, drink_profile: null, option_groups: [], pair_product_id: null, archived: false, ...o })
const price = (outlet_id: string, product_id: number, p: number, available = true): OutletProductRow => ({ outlet_id, product_id, price: p, available, ingredient_cost: null })
const banner = (o: Partial<Banner> = {}): Banner => ({ id: 1, title: 'Offer', image: '/b.webp', from: '2026-12-23', to: '2026-12-31', productIds: [], outlet: null, ...o })
const build = (o: Partial<Parameters<typeof web.buildWeb>[0]> = {}) => web.buildWeb({ outlets, categories, products: [], prices: [], banners: [], ...o })

// ---- the menu ----

test('the menu lists what is on sale, per visible category, in the order of the categories', () => {
  const products = [product(12, 'Latte', 1), product(11, 'Espresso', 1), product(21, 'Jasmine', 2), product(31, 'Cake', 3), product(13, 'Old', 1, { archived: true }), product(14, 'No price', 1), product(15, 'Sold out everywhere', 1)]
  const prices = [...[11, 12, 13, 21, 31].map((id) => price('gmp', id, id * 1000)), price('gmp', 15, 9000, false), price('sem', 15, 9000, false)]
  expect(build({ products, prices }).menu).toEqual([
    { id: 1, name: 'Coffee', items: [{ id: 11, name: 'Espresso', price: '11' }, { id: 12, name: 'Latte', price: '12' }] },
    { id: 2, name: 'Tea', items: [{ id: 21, name: 'Jasmine', price: '21' }] },
  ])
})

test('an item sold out at one outlet stays, and different prices show as a range', () => {
  const { menu, varies } = build({ products: [product(11, 'Latte', 1), product(12, 'Mocha', 1), product(13, 'Tonic', 1)],
    prices: [price('gmp', 11, 42000), price('sem', 11, 45000), price('gmp', 12, 40000, false), price('sem', 12, 42500), price('gmp', 13, 30000), price('sem', 13, 30000)] })
  expect(menu[0].items.map((i) => i.price)).toEqual(['42–45', '42.5', '30'])
  expect(varies).toBe(true)
  expect(build({ products: [product(11, 'Latte', 1)], prices: [price('gmp', 11, 42000), price('sem', 11, 42000)] }).varies).toBe(false)
})

test('things in the display case have a name and no price; oat milk is an extra, not a line', () => {
  const products = [product(41, 'Croissant', 2, { kind: 'display' }), product(2027, 'Oat Milk', 2)]
  expect(build({ products, prices: [price('gmp', 2027, 9000)] }).menu).toEqual([{ id: 2, name: 'Tea', items: [{ id: 41, name: 'Croissant', price: null }] }])
})

test('the pictured cups follow the catalogue: name, first sentence, price, photo', () => {
  const products = [product(2102, 'Coconut Matcha', 1, { description: 'Over ice. With flakes.' }), product(2101, 'Caramel', 1), product(2103, 'No photo', 1, { image_path: null }), product(2055, 'Fish', 1), product(2104, 'Hidden', 3)]
  const { cups, plates } = build({ products, prices: [price('gmp', 2101, 40000), price('sem', 2101, 42000), price('gmp', 2102, 48000), price('gmp', 2103, 1000), price('gmp', 2104, 1000), price('gmp', 2055, 65000)] })
  expect(cups).toEqual([
    { id: 2101, name: 'Caramel', text: null, image: '/p/2101.webp', price: 'Rp 40.000 – 42.000' },
    { id: 2102, name: 'Coconut Matcha', text: 'Over ice.', image: '/p/2102.webp', price: 'Rp 48.000' },
  ])
  expect(plates.map((p) => p.name)).toEqual(['Fish'])
})

// ---- offers ----

test('offer dates', () => {
  expect(web.dateRange('2026-12-23', '2027-01-10')).toBe('December 23 – January 10')
  expect(web.dateRange('2026-12-23', '2026-12-31')).toBe('December 23 – 31, 2026')
  expect(web.dateRange('2027-03-28', '2027-04-02')).toBe('March 28 – April 2, 2027')
  expect(web.dateRange('2027-01-05', '2027-01-05')).toBe('January 5, 2027')
})

test('an offer says what it covers and leads to its part of the menu', () => {
  const products = [product(11, 'Latte', 1), product(12, 'Mocha', 1), product(21, 'Jasmine', 2), product(31, 'Cake', 3)], prices = [11, 12, 21, 31].map((id) => price('gmp', id, 1000))
  const offers = (b: Partial<Banner>) => build({ products, prices, banners: [banner(b)] }).offers
  expect(offers({})[0]).toEqual({ id: 1, title: 'Offer', image: '/b.webp', dates: 'December 23 – 31, 2026', covers: 'All food & drinks', href: '#menu' })
  expect(offers({ productIds: [12, 11] })[0]).toMatchObject({ covers: 'Mocha, Latte', href: '#menu-1' })
  expect(offers({ productIds: [11, 21] })[0]).toMatchObject({ covers: 'Latte, Jasmine', href: '#menu' })
  expect(offers({ outlet: 'sem' })[0].covers).toBe('All food & drinks, at Semanggi only')
  expect(offers({ outlet: 'closed' })).toEqual([])
  expect(offers({ productIds: [31, 999] })).toEqual([]) // nobody can buy these now
})

test('a long list of items is cut short', () => {
  const ids = [11, 12, 13, 14, 15, 16, 17], products = ids.map((id) => product(id, 'P' + id, 1)), prices = ids.map((id) => price('gmp', id, 1000))
  expect(build({ products, prices, banners: [banner({ productIds: ids })] }).offers[0].covers).toBe('P11, P12, P13, P14 and 3 more')
})

test('the heading of the offers', () => {
  const season = (...b: Partial<Banner>[]) => build({ banners: b.map(banner) }).season
  expect(season({ from: '2026-12-23', to: '2027-01-10' }, { from: '2027-01-01', to: '2027-01-12' })).toEqual({ title: 'Holiday offers', dates: 'December 23 to January 12' })
  expect(season({ from: '2027-03-01', to: '2027-03-31' })).toEqual({ title: 'Offers', dates: 'March 1 to 31' })
  expect(season()).toBeNull()
})

test('offers come and go by their dates in Jakarta', async () => {
  const titles = async (now: Date) => (await web.loadWeb(now)).offers.map((o) => o.title)
  const xmas = 'Merry Christmas: 20% discount', matcha = 'Matcha Series: Buy 2 Get 1', taro = 'Taro Series: 2nd cup 50% off'
  expect(await titles(at('2026-12-23'))).toEqual([xmas, matcha, taro])
  expect(await titles(new Date('2026-12-31T16:59:00Z'))).toEqual([xmas, matcha, taro]) // 23:59 in Jakarta
  expect(await titles(new Date('2026-12-31T17:00:00Z'))).toEqual([xmas, taro])
  expect(await titles(at('2027-01-10'))).toEqual([xmas, taro])
  const after = await web.loadWeb(at('2027-01-11'))
  expect(after.offers).toEqual([])
  expect(after.season).toBeNull()
})

// ---- the whole page in file mode ----

test('file mode has everything the page shows, and every picture exists', async () => {
  const d = await web.loadWeb(at('2026-12-23'))
  expect(d.menu.map((g) => g.name)).toEqual(['Coffee', 'Signature Drinks', 'Matcha Series', 'Tea', 'Sparkling', 'Non Coffee', 'Snack'])
  expect(d.cups).toHaveLength(4)
  expect(d.plates).toHaveLength(3)
  expect(d.offers[1]).toMatchObject({ covers: 'Matcha Latte, Matcha Strawberry, Coconut Matcha', href: '#menu-3' })
  expect(d.settings).toMatchObject({ earnRate: 10000, stampGoal: 10 })
  for (const src of [...d.offers, ...d.cups, ...d.plates].map((x) => x.image).concat(Object.values(web.PHOTOS).map((p) => p.src))) expect(existsSync('public' + src), src).toBe(true)
})

// ---- words ----

test('counts and lists in words', () => {
  expect([web.count(6), web.count(10), web.count(21)]).toEqual(['six', 'ten', '21'])
  expect([web.nth(11), web.nth(9), web.nth(21)]).toEqual(['the eleventh', 'the ninth', 'number 21'])
  expect(web.cityList(outlets.concat({ ...outlet('tng', 'T'), city: 'Tangerang' }, { ...outlet('feb', 'F'), city: 'Depok' }))).toBe('Jakarta, Tangerang and Depok')
})

test('opening hours only when both are known', () => {
  expect(web.hours({ open_time: '08:00:00', close_time: '22:00:00' })).toBe('Open 08:00 to 22:00')
  expect(web.hours({ open_time: '08:00:00', close_time: null })).toBeNull()
  expect(web.hours({ open_time: null, close_time: null })).toBeNull()
})
