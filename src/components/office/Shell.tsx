/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import type { ReactNode } from 'react'
import { officeSignOut } from '@/app/(office)/office/login/actions'
import { staffSignOut } from '@/app/(staff)/staff/login/actions'
import { LOGO } from '@/content/brand'
import type { Staff } from '@/lib/auth'
import { loadWaiting } from '@/lib/office-data'

const PAGES = {
  staff: [['orders', 'Pesanan', 'pesanan baru'], ['stamp', 'Meja stamp']],
  admin: [['reports', 'Laporan'], ['orders', 'Pesanan', 'perlu refund'], ['catalogue', 'Katalog'], ['promos', 'Promo'], ['settings', 'Pengaturan']],
}

/** The frame of every back office page. The number in the menu is what waits for somebody: new orders at the outlet, or refunds for management. */
export async function Shell({ staff, page, outlet, children }: { staff: Staff; page: string; outlet?: { id: string; name: string } | null; children: ReactNode }) {
  const n = staff.role === 'admin' || outlet ? await loadWaiting(outlet?.id ?? null) : 0
  return (
    <div className={`shell ${staff.role}`}>
      <div className="side">
        <img className="logo" src={LOGO} alt="E+E Coffee Kitchen" />
        <nav aria-label="Back office">
          {PAGES[staff.role].map(([path, title, waiting]) => (
            <Link key={path} href={`/${staff.role === 'admin' ? 'office' : 'staff'}/${path}${outlet && staff.outlets.length > 1 ? `?outlet=${outlet.id}` : ''}`} aria-current={path === page ? 'page' : undefined}>{title}{waiting && n > 0 && <em aria-label={`${n} ${waiting}`}>{n}</em>}</Link>
          ))}
        </nav>
        <form className="me" action={staff.role === 'admin' ? officeSignOut : staffSignOut}><span><b>{staff.name}</b><br />{staff.role === 'admin' ? 'Manajemen, semua outlet' : outlet?.name}</span><button>Keluar</button></form>
      </div>
      <main>{children}</main>
    </div>
  )
}
