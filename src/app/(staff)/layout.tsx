import type { Metadata } from 'next'
import { outfit } from '@/styles/font'
import '@/styles/office.css'

export const metadata: Metadata = { title: 'Staf E+E', robots: { index: false }, icons: { icon: '/favicon.svg' } }

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={outfit.variable}>
      <body>
        {children}
        <div id="ts" role="status" />
      </body>
    </html>
  )
}
