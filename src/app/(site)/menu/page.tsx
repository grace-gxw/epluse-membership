import { redirect } from 'next/navigation'
import { getMember } from '@/lib/auth'
import { loadMyOrders } from '@/lib/orders'
import { loadOutlets } from '@/lib/site-data'
import { lastOutlet } from '@/lib/stores'

/** "Menu" without a store: the last one this phone looked at, else the one of the last order, else the list. */
export default async function AnyMenu() {
  const [outlets, gate] = await Promise.all([loadOutlets(), getMember()])
  const o = await lastOutlet(outlets) ?? (gate.kind === 'member' ? (await loadMyOrders(gate.member.userId, 1)).map((x) => outlets.find((o) => o.id === x.outlet.id))[0] : null)
  redirect(o ? `/menu/${o.id}` : '/stores')
}
