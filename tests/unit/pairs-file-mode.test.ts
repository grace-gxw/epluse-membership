import { afterEach, beforeEach, expect, test, vi } from 'vitest'

vi.mock('@/lib/supabase/server', () => ({ supabaseServer: () => { throw new Error('supabase must not be used in file mode') } }))
vi.mock('next/headers', () => ({ cookies: vi.fn() }))

beforeEach(() => { vi.resetModules(); vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '') })
afterEach(() => vi.unstubAllEnvs())

test('in file mode the seed has no pairs', async () => {
  const { loadPairs } = await import('@/lib/site-data')
  expect(await loadPairs('gmp', 2003)).toEqual([])
})

test('a manual pair shows up when it is on sale at the outlet', async () => {
  vi.doMock('@/lib/file-data', async (orig) => {
    const real = await orig<typeof import('@/lib/file-data')>()
    return { ...real, fileProducts: () => real.fileProducts().map((p) => (p.id === 2003 ? { ...p, pair_product_id: 2048 } : p)) }
  })
  const { loadPairs } = await import('@/lib/site-data')
  expect(await loadPairs('gmp', 2003)).toEqual([2048])
  expect(await loadPairs('nowhere', 2003)).toEqual([])
})
