import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/auth'

/** Outlet staff and management each have their own pages. */
export default async function StaffStart() {
  redirect((await requireStaff()).role === 'admin' ? '/staff/reports' : '/staff/orders')
}
