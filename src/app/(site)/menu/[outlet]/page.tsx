import { redirect } from 'next/navigation'
import { MenuView } from '@/components/menu/MenuView'
import { getMember } from '@/lib/auth'
import { flatItems } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'
import { usualIds } from '@/lib/order-view'
import { loadMyOrders } from '@/lib/orders'
import { loadOutlets, loadQueue } from '@/lib/site-data'
import { closedText, waitMinutes } from '@/lib/store-view'
import { hoursOf } from '@/lib/stores'

export const metadata = { title: 'Menu · E+E' }

export default async function MenuPage({ params, searchParams }: { params: Promise<{ outlet: string }>; searchParams: Promise<{ item?: string; drink?: string; cat?: string }> }) {
  const [{ outlet }, asked] = await Promise.all([params, searchParams])
  const [page, outlets, gate] = await Promise.all([loadMenuPage(outlet), loadOutlets(), getMember()])
  const o = outlets.find((x) => x.id === outlet)
  if (!page || !o) redirect('/stores') // an old link to a store that is no longer there
  const [queue, orders] = await Promise.all([loadQueue(outlet), gate.kind === 'member' ? loadMyOrders(gate.member.userId) : []])
  const items = flatItems(page.menu), want = Number(asked.item ?? asked.drink) // ?drink= is in links from before
  return (
    <MenuView key={outlet} menu={page.menu} ctx={{ outlet, member: page.member, pts: page.pts }}
      wait={{ closed: closedText(hoursOf(o), new Date()), queue, minutes: waitMinutes(o.lead_minutes, queue) }}
      usual={usualIds(orders).filter((id) => items.some((i) => i.id === id && i.available)).slice(0, 3)}
      open={items.find((i) => i.id === want)?.id ?? null} category={asked.cat ?? null} />
  )
}
