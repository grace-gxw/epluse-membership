import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/auth'

export default async function OfficeStart() { await requireStaff({ admin: true }); redirect('/office/reports') }
