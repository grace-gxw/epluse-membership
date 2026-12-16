import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const serverClient = vi.fn(() => { throw new Error('supabase must not be used in file mode') })
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: () => serverClient() }))
vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn(), notFound: vi.fn() }))

beforeEach(() => { vi.resetModules(); vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', ''); serverClient.mockClear() })
afterEach(() => vi.unstubAllEnvs())

const data = () => import('@/lib/file-data')

test('fileMode follows NEXT_PUBLIC_SUPABASE_URL', async () => {
  expect((await data()).fileMode).toBe(true)
  vi.resetModules(); vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost:54321')
  expect((await data()).fileMode).toBe(false)
})

test('outlets', async () => {
  const o = (await data()).fileOutlets()
  expect(o.map((r) => r.id)).toEqual(['gmp', 'tri', 'sem', 'moi', 'tng', 'feb'])
  expect(o.every((r) => r.slot_minutes === 15 && r.lead_minutes === 20 && r.open_time === null && r.close_time === null)).toBe(true)
})

test('outlet products and ids match the seed', async () => {
  const d = await data()
  const rows = d.fileOutletProducts('gmp')
  expect(rows).toHaveLength(40)
  const byName = (n: string) => d.fileProducts().find((p) => p.name === n)!
  const price = (n: string) => rows.find((r) => r.product_id === byName(n).id)!.price
  expect(price('Latte')).toBe(42000)
  expect(price('Oat Milk (Additional)')).toBe(9000)
  expect(d.fileCategories().map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  expect(byName('Latte').category_id).toBe(1)
})

test('settings defaults', async () => {
  expect((await data()).fileSettings()).toEqual({ earn_rate: 10000, points_divisor: 300, service_fee: 0,
    tiers: [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]], stamp_goal: 10 })
})

test('loadOutletCatalogue reads the file without touching Supabase', async () => {
  const d = await data()
  const { loadOutletCatalogue } = await import('@/lib/catalogue')
  const cat = await loadOutletCatalogue('gmp', true)
  const id = (n: string) => d.fileProducts().find((p) => p.name === n)!.id
  expect(cat.items.get(id('Latte'))).toMatchObject({ price: 42000, memberDiscount: 0, orderable: true })
  const milk = cat.groups.get(id('Latte'))!.find((g) => g.name === 'Milk')!
  expect(milk.choices.find((c) => c.name === 'Oat Milk')?.price).toBe(9000)
  expect(cat.groups.get(id('Espresso'))).toEqual([])
  expect(cat.outlet).toMatchObject({ id: 'gmp', slotMinutes: 15, openTime: null })
  expect(cat.settings).toMatchObject({ earnRate: 10000, stampGoal: 10 })
  await expect(loadOutletCatalogue('nope', false)).rejects.toThrow()
  expect(serverClient).not.toHaveBeenCalled()
})

test('getMember is anon and placeOrder is unavailable', async () => {
  const { getMember } = await import('@/lib/auth')
  expect(await getMember()).toEqual({ kind: 'anon' })
  const { placeOrder } = await import('@/app/(site)/checkout/actions')
  expect(await placeOrder({})).toEqual({ ok: false, error: 'ordering_unavailable' })
  const { errorMessage } = await import('@/lib/errors')
  expect(errorMessage('ordering_unavailable')).toBe('Ordering opens soon.')
  const { joinAction } = await import('@/app/(site)/join/actions')
  expect(await joinAction({ step: 'phone' }, new FormData())).toEqual({ step: 'phone', error: 'Sign-in opens soon.' })
  expect(serverClient).not.toHaveBeenCalled()
})
