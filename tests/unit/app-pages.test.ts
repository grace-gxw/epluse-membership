import { createElement, type ReactNode } from 'react'
import { prerender } from 'react-dom/static'
import { expect, test, vi } from 'vitest'

// Every screen of the phone app as the server sends it in file mode: no database, no accounts, and ordering is off.
const go = (kind: string) => (to?: string) => { throw new Error(`${kind} ${to ?? ''}`.trim()) }
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined, getAll: () => [], set() {} }) }))
vi.mock('next/navigation', () => ({ redirect: go('redirect'), notFound: go('notFound'), useRouter: () => ({ push() {}, replace() {}, refresh() {} }), usePathname: () => '/home' }))
vi.mock('@/lib/supabase/server', () => ({ supabaseServer: () => { throw new Error('supabase must not be used in file mode') } }))
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')

type Page = { default: (p: never) => unknown }
const args = (params: object, search: object) => ({ params: Promise.resolve(params), searchParams: Promise.resolve(search) }) as never
async function html(page: Promise<Page>, params = {}, search = {}): Promise<string> {
  const node = (await (await page).default(args(params, search))) as ReactNode
  return new Response((await prerender(createElement('main', null, node))).prelude).text()
}

test.each([
  ['home', () => html(import('@/app/(site)/home/page')), 'Good days start here'],
  ['stores', () => html(import('@/app/(site)/stores/page')), 'Trisakti'],
  ['menu', () => html(import('@/app/(site)/menu/[outlet]/page'), { outlet: 'gmp' }), 'Coffee Aren Latte'],
  ['checkout', () => html(import('@/app/(site)/checkout/page')), 'Your order'],
  ['orders', () => html(import('@/app/(site)/orders/page')), 'Your orders in one place'],
  ['me', () => html(import('@/app/(site)/me/page')), 'Log in opens soon.'],
  ['card', () => html(import('@/app/(site)/card/page')), 'Ten cups, then one free'],
  ['join', () => html(import('@/app/(site)/join/page')), 'Log in opens soon.'],
  ['profile of a new member', () => html(import('@/app/(site)/join/profile/page')), 'Log in opens soon.'],
  ['privacy', () => html(import('@/app/(site)/privacy/page')), 'Midtrans'],
  ['not found', () => html(import('@/app/(site)/not-found')), 'We cannot find that page'],
])('%s opens without a database', async (_, page, text) => {
  const h = await page()
  expect(h).toContain(text)
  expect(h).not.toMatch(/Nadia|\bkm\b|undefined|NaN|Oat Milk \(/) // nothing from the mockup's examples, nothing half filled in
})

test('old addresses lead to the new screens', async () => {
  await expect(html(import('@/app/(site)/bag/page'))).rejects.toThrow('redirect /checkout')
  await expect(html(import('@/app/(site)/me/perks/page'))).rejects.toThrow('redirect /me/rewards')
  await expect(html(import('@/app/(site)/menu/page'))).rejects.toThrow('redirect /stores')
  await expect(html(import('@/app/(site)/menu/[outlet]/[product]/page'), { outlet: 'gmp', product: '2003' })).rejects.toThrow('redirect /menu/gmp?item=2003')
  await expect(html(import('@/app/(site)/menu/[outlet]/page'), { outlet: 'nowhere' })).rejects.toThrow('redirect /stores')
  const menu = (search: object) => html(import('@/app/(site)/menu/[outlet]/page'), { outlet: 'gmp' }, search)
  for (const old of [{ drink: '2003' }, { item: '2003' }]) expect(await menu(old)).toContain('<dialog')
  expect(await menu({})).not.toContain('<dialog')
})
