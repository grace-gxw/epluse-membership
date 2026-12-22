import 'server-only'
import { redirect } from 'next/navigation'
import { requireStaff } from './auth'
import { loadOutlets } from './site-data'

/** For the two pages of outlet staff: who is it, and at which of their outlets. Management has pages of its own. */
export async function requireCounter(wanted: string | string[] | undefined) {
  const [staff, all] = await Promise.all([requireStaff(), loadOutlets()])
  if (staff.role === 'admin') redirect('/staff')
  const outlets = all.filter((o) => staff.outlets.includes(o.id)).map(({ id, name }) => ({ id, name }))
  return { staff, outlets, outlet: outlets.find((o) => o.id === wanted) ?? outlets[0] ?? null }
}

/** For the pages of management. */
export async function requireManagement() {
  const [staff, all] = await Promise.all([requireStaff({ admin: true }), loadOutlets()])
  return { staff, outlets: all.map(({ id, name, short_name }) => ({ id, name, short: short_name })) }
}
