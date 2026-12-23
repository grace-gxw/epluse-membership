import jsQR from 'jsqr'
import QRCode from 'qrcode'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// The whole landing page as the server sends it, in file mode: no database, no login, no JavaScript.
let host = 'kopi.example'
vi.mock('next/headers', () => ({ headers: async () => new Headers({ host, 'x-forwarded-proto': 'https' }), cookies: () => { throw new Error('the landing page has no accounts') } }))
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
const page = await import('@/app/(web)/page')
const { Photo } = await import('@/components/web/Photo')

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T12:00:00+07:00') }); vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', ''); host = 'kopi.example' })
afterEach(() => vi.useRealTimers())
const html = async () => renderToStaticMarkup(await page.default())

/** What a phone camera reads from the drawn code. */
function scan(markup: string): string | undefined {
  const svg = /<svg[^>]*viewBox="-4 -4 (\d+) \1"[^>]*>.*?<path d="([^"]*)"/.exec(markup)!, n = Number(svg[1]), k = 4, px = new Uint8ClampedArray((n * k) ** 2 * 4).fill(255)
  for (const [, x, y] of svg[2].matchAll(/M(\d+) (\d+)h1v1h-1z/g)) for (let i = 0; i < k * k; i++) px.fill(0, ...[0, 3].map((o) => (((+y + 4) * k + Math.floor(i / k)) * n * k + (+x + 4) * k + (i % k)) * 4 + o) as [number, number])
  return jsQR(px, n * k, n * k)?.data
}

test('all sections in the order of the mockup, readable without JavaScript', async () => {
  const h = await html()
  expect([...h.matchAll(/<h[12][^>]*>(.*?)<\/h[12]>/g)].map((m) => m[1])).toEqual(['Good days start here.', 'Holiday offers', 'New at the bar', 'Then the kitchen', 'The whole menu',
    'Ten cups, the eleventh is on us.', 'Order on the way. Collect when it’s ready.', 'Six places to sit down', 'Same time tomorrow?'])
  expect(h).toContain('One offer per order.')
  expect(h.match(/<details/g)).toHaveLength(7)
  expect(h.match(/<details open=""/g)).toHaveLength(7)
  expect(h).not.toMatch(/Staff|Croissant|Oat Milk \(/)
  expect(h).not.toContain('Open 0') // no opening hours are filled in here
})

test('links stay on one address without a domain, and the code holds the full one', async () => {
  const h = await html()
  expect(h).toContain('href="/home"')
  expect(h).toContain('href="/privacy"')
  expect(scan(h)).toBe('https://kopi.example/home')
  host = '192.168.1.5:3100'
  expect(scan(await html())).toBe('https://192.168.1.5:3100/home')
})

test('with a domain the app has its own address', async () => {
  vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', 'eecoffee.example')
  const h = await html()
  expect(h).toContain('href="https://app.eecoffee.example/home"')
  expect(h).toContain('href="https://app.eecoffee.example/privacy"')
  expect(scan(h)).toBe('https://app.eecoffee.example/home')
  expect(String((await page.generateMetadata()).metadataBase)).toBe('https://eecoffee.example/')
})

test('after the last offer its section and its menu link are gone', async () => {
  expect(await html()).toContain('href="#offers"')
  vi.setSystemTime(new Date('2027-01-11T00:00:00+07:00'))
  const h = await html()
  expect(h).not.toMatch(/offers|One offer/)
  expect(h).toContain('New at the bar')
})

test('a picture that management uploaded is shown from its own address', () => {
  const src = 'https://abc.supabase.co/storage/v1/object/public/products/x.webp'
  expect(renderToStaticMarkup(Photo({ photo: { src, w: 960, h: 1200, alt: '' }, sizes: '50vw' }))).toContain(`src="${src}"`)
})

test('what search engines and shared links show', async () => {
  const m = await page.generateMetadata()
  expect(m.description).toBe('Coffee, matcha, plates and cakes at six E+E outlets in Jakarta, Tangerang and Depok. Order ahead from your phone and collect.')
  expect(m.openGraph?.images).toMatchObject([{ url: '/assets/web/share.jpg', width: 1200, height: 630 }])
})

test('the scanner of this test reads an ordinary code', () => {
  const { size, data } = QRCode.create('hello', { errorCorrectionLevel: 'M' }).modules
  const d = [...data].map((on, i) => (on ? `M${i % size} ${Math.floor(i / size)}h1v1h-1z` : '')).join('')
  expect(scan(`<svg viewBox="-4 -4 ${size + 8} ${size + 8}"><path d="${d}"`)).toBe('hello')
})
