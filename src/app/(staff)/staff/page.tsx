import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/auth'

export default async function StaffStart() { redirect((await requireStaff()).role === 'admin' ? '/office' : '/staff/orders') }
