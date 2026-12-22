import type { Metadata } from 'next'
import '@/styles/office.css'

export const metadata: Metadata = { title: 'Staf E+E', robots: { index: false }, icons: { icon: '/favicon.svg' } }

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <div id="ts" role="status" />
      </body>
    </html>
  )
}
