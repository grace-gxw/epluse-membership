'use server'
import { setStatus } from '@/app/(staff)/staff/orders/actions'
import { requireStaff } from '@/lib/auth'

export async function refundOrder(id: string) { await requireStaff({ admin: true }); return setStatus(id, 'refunded') }
