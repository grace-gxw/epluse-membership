import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ClaimBirthday } from '@/components/member/ClaimBirthday'
import { RewardList } from '@/components/member/RewardList'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { storesHref } from '@/components/site/nav'
import { Tabs } from '@/components/site/Sheet'
import { Icon, Top } from '@/components/site/ui'
import { requireMember } from '@/lib/auth'
import { loadMe, type Birthday } from '@/lib/member-data'
import { loadMenuPage } from '@/lib/menu-data'
import { loadMyOrders } from '@/lib/orders'
import { expiryText, rewardItems, rulerMarks } from '@/lib/rewards'
import { loadOutlets, loadSiteSettings } from '@/lib/site-data'
import { lastOutlet } from '@/lib/stores'

export const metadata = { title: 'Rewards · E+E' }

export default async function RewardsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [asked, m] = await Promise.all([searchParams, requireMember('/me/rewards')])
  const [me, settings, outlets, orders] = await Promise.all([loadMe(m), loadSiteSettings(), loadOutlets(), loadMyOrders(m.userId, 1)])
  const outlet = await lastOutlet(outlets) ?? outlets.find((o) => o.id === orders[0]?.outlet.id) ?? outlets[0], page = outlet && await loadMenuPage(outlet.id)
  if (!page) redirect('/me')
  const items = rewardItems(page.menu), { balance, stamps, stampGoal: goal, nextExpiryAt, nextExpiryPoints } = me.points
  const max = items.at(-1)?.pts ?? 0, next = items.find((i) => i.pts > balance), expiry = expiryText(nextExpiryAt, nextExpiryPoints)
  const free = Math.floor(stamps / goal), rest = goal - stamps, pts = settings.birthdayPoints
  const BIRTHDAY: Record<Birthday, string> = {
    unknown: `${pts} points, once a year. Add your birthday to get them in your month.`, later: `${pts} points, once a year, in your birthday month.`,
    claimable: `It is your month. ${pts} points are ready.`, claimed: 'You had this year’s points. See you next birthday.',
  }
  return (
    <>
      <LiveRefresh table="points_ledger" filter={`member_id=eq.${m.userId}`} />
      <Top title="Rewards" back="/me" />
      <div className="pad">
        <div className="row sp bal"><p>Your points{expiry && <><br /><span className="mut sm">{expiry}</span></>}</p><p className="ttl pts">{balance}</p></div>
        {items.length > 0 && <>
          <div className="rul" aria-hidden="true"><i style={{ width: `${Math.min(100, (balance / max) * 100)}%` }} />{rulerMarks(items.map((i) => i.pts)).map((c) => <span key={c} className={c <= balance ? 'f' : ''} style={{ left: `${(c / max) * 100}%` }}>{c}</span>)}</div>
          <p className="sm next">{next ? `${next.pts - balance} more for ${next.name}` : 'Enough for anything on the list'}</p>
        </>}
        <Tabs names={['Points store', 'My rewards']} start={asked.tab === 'mine' ? 1 : 0} panels={[
          <div key="store">
            <Link className="link" href={storesHref({ next: '/me/rewards' })}><span><Icon n="pin" /><span><b>{outlet.name}</b><small>What points buy at this store</small></span></span><Icon n="next" /></Link>
            {items.length ? <RewardList key={outlet.id} outlet={{ id: outlet.id, name: outlet.name }} items={items} balance={balance} code={m.code} pts={page.pts} /> : <div className="empty"><p className="ttl">Nothing here yet</p><p className="mut">No item at this store has a points price.</p></div>}
          </div>,
          <div key="mine">
            {pts > 0 && (
              <article className="box"><h2 className="ttl">Birthday treat</h2><p className="mut">{BIRTHDAY[me.birthday]}</p>
                {me.birthday === 'unknown' ? <Link className="btn ln" href="/me/profile">Add my birthday</Link> : me.birthday === 'claimable' && <ClaimBirthday points={pts} />}</article>
            )}
            <article className="box"><h2 className="ttl">Free drink</h2>
              <p className="mut">{free ? `${free === 1 ? 'One is' : `${free} are`} ready. Show your code at the counter.` : `${rest} more ${rest === 1 ? 'stamp' : 'stamps'}, then claim it at the counter.`}</p><Link className={free ? 'btn' : 'btn ln'} href="/card">See my stamp card</Link></article>
          </div>,
        ]} />
      </div>
    </>
  )
}
