import type { Metadata, Viewport } from 'next'
import { outfit } from '@/styles/font'
import '@/styles/brand.css'
import '@/styles/web.css'

export const metadata: Metadata = { title: 'E+E Coffee Kitchen', icons: { icon: '/favicon.svg' } }
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function WebLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={outfit.variable} data-scroll-behavior="smooth"><body>{children}</body></html>
}
