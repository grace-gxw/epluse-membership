import { notFound } from 'next/navigation'
import { OutletPick, RewardList } from '@/components/member/RewardList'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { requireMember } from '@/lib/auth'
import { loadMenuPage } from '@/lib/menu-data'
import { loadMyOrders } from '@/lib/orders'
import { rewardItems } from '@/lib/rewards'
import { loadOutlets } from '@/lib/site-data'

export const metadata = { title: 'Perks · E+E' }

export default async function PerksPage({ searchParams }: { searchParams: Promise<{ outlet?: string }> }) {
  const m = await requireMember('/me/perks')
  const [asked, outlets, last] = await Promise.all([searchParams, loadOutlets(), loadMyOrders(m.userId, 1)])
  const outlet = asked.outlet ? outlets.find((o) => o.id === asked.outlet) : outlets.find((o) => o.id === last[0]?.outlet.id) ?? outlets[0]
  const page = outlet && await loadMenuPage(outlet.id)
  if (!page) notFound()
  const items = rewardItems(page.menu), balance = page.member?.balance ?? 0
  return (
    <div className="wrap pgx acc">
      <LiveRefresh table="points_ledger" filter={`member_id=eq.${m.userId}`} />
      <h1 className="sf">Perks</h1>
      <div className="ac-line"><p>You have <b>{balance} points</b>. They buy whole items from the menu.</p><OutletPick outlets={outlets.map(({ id, name }) => ({ id, name }))} value={outlet.id} /></div>
      {items.length ? <RewardList key={outlet.id} outlet={{ id: outlet.id, name: outlet.name }} items={items} balance={balance} code={m.code} pts={page.pts} /> : <div className="ac-empty"><p>Nothing at this outlet has a points price yet.</p></div>}
    </div>
  )
}
