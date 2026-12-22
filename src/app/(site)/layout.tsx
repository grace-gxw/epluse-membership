import type { Metadata, Viewport } from 'next'
import { getMember } from '@/lib/auth'
import { fileMode, fileOutlets } from '@/lib/file-data'
import { supabaseServer } from '@/lib/supabase/server'
import { BagBar } from '@/components/site/BagBar'
import { Cursor } from '@/components/site/Cursor'
import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { Loader } from '@/components/site/Loader'
import { OutletSwitchModal, type OutletName } from '@/components/site/OutletSwitchModal'
import { TabBar } from '@/components/site/TabBar'
import '@/styles/prototype/luwak.css'
import '@/styles/prototype/base.css'
import '@/styles/prototype/refinements.css'
import '@/styles/member.css'

export const metadata: Metadata = {
  title: 'E+E Members Club',
  description: 'Order ahead at E+E Coffee Kitchen, earn points and stamps on one pass that works at every outlet.',
  icons: { icon: '/favicon.svg' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

async function firstName(): Promise<string | null> {
  try {
    const g = await getMember()
    return g.kind === 'member' ? g.member.name.split(' ')[0] : null
  } catch { return null } // no database yet: show the guest view
}

async function outletNames(): Promise<OutletName[]> {
  if (fileMode) return fileOutlets().map(({ id, name, short_name }) => ({ id, name, short_name }))
  try {
    const sb = await supabaseServer()
    const { data, error } = await sb.from('outlets').select('id,name,short_name').order('sort')
    return error ? [] : data ?? []
  } catch { return [] }
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [name, outlets] = await Promise.all([firstName(), outletNames()])
  return (
    <html lang="en">
      <body>
        <Loader />
        <Header member={name ? { firstName: name } : null} />
        <main id="app">{children}</main>
        <Footer />
        <div id="ts" />
        <TabBar member={!!name} />
        <BagBar outlets={outlets} />
        <OutletSwitchModal outlets={outlets} />
        <Cursor />
      </body>
    </html>
  )
}
