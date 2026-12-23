import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { requireStaff } from './auth'
import { loadWaiting } from './office-data'
import { loadOutlets } from './site-data'

/** For the two pages of outlet staff: who is it, and at which of their outlets. Management has pages of its own. */
export const requireCounter = cache(async (wanted: string | string[] | undefined) => {
  const [staff, all] = await Promise.all([requireStaff(), loadOutlets()])
  if (staff.role === 'admin') redirect('/office')
  const outlets = all.filter((o) => staff.outlets.includes(o.id)).map(({ id, name }) => ({ id, name }))
  return { staff, outlets, outlet: outlets.find((o) => o.id === wanted) ?? outlets[0] ?? null }
})

/** The title of a staff page. The new orders are counted in front, so the tab says it while another one is open. */
export async function counterTitle(page: string, wanted: string | string[] | undefined) {
  const { outlet } = await requireCounter(wanted), n = outlet ? await loadWaiting(outlet.id) : 0
  return { title: `${n ? `(${n}) ` : ''}${page} · Staf E+E` }
}

/** For the pages of management. */
export async function requireManagement() {
  const [staff, all] = await Promise.all([requireStaff({ admin: true }), loadOutlets()])
  return { staff, outlets: all.map(({ id, name }) => ({ id, name })) }
}
