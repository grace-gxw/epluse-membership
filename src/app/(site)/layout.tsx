import type { Metadata, Viewport } from 'next'
import { OutletSwitchModal } from '@/components/site/OutletSwitchModal'
import { TabBar } from '@/components/site/TabBar'
import { loadOutlets } from '@/lib/site-data'
import { outfit } from '@/styles/font'
import '@/styles/app.css'

export const metadata: Metadata = {
  title: 'E+E Coffee Kitchen',
  description: 'Order ahead at E+E Coffee Kitchen, and collect points and stamps at every outlet.',
  icons: { icon: '/favicon.svg', apple: '/assets/app/apple-touch-icon.png' },
  // A plain file and not app/manifest.ts: that one would also count for the landing page and the back office.
  manifest: '/assets/app/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'E+E', statusBarStyle: 'default' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const outlets = await loadOutlets().catch(() => [])
  return (
    <html lang="en" className={outfit.variable}>
      <body>
        <div className="app">
          <main id="app">{children}</main>
          <TabBar />
        </div>
        <OutletSwitchModal outlets={outlets.map(({ id, name }) => ({ id, name }))} />
        <div id="ts" role="status" />
      </body>
    </html>
  )
}
