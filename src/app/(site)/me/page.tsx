import Link from 'next/link'
import { BirthdayReward } from '@/components/member/BirthdayReward'
import { Qr } from '@/components/member/Qr'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { requireMember } from '@/lib/auth'
import { dayText } from '@/lib/dates'
import { loadMe } from '@/lib/member-data'
import { isActive, pickupNo, STATUS } from '@/lib/order-view'
import { loadMyOrders } from '@/lib/orders'
import { memberQr } from '@/lib/qr'
import { expiryText, pointsText, tierProgress } from '@/lib/rewards'
import { loadSiteSettings } from '@/lib/site-data'

export const metadata = { title: 'My pass · E+E' }

export default async function MePage() {
  const m = await requireMember('/me')
  const [me, settings, orders] = await Promise.all([loadMe(m), loadSiteSettings(), loadMyOrders(m.userId, 5)])
  const p = me.points, tier = tierProgress(p.lifetime, settings.tiers), expiry = expiryText(p.nextExpiryAt, p.nextExpiryPoints)
  const active = orders.find((o) => isActive(o.status)), free = p.stamps >= p.stampGoal
  return (
    <div className="wrap pgx acc">
      <LiveRefresh table="points_ledger" filter={`member_id=eq.${m.userId}`} />
      <h1 className="sf">Hello, {m.name.split(' ')[0]}</h1>
      <div className="ac-pass">
        <div>
          <p className="ac-k">Your points</p>
          <p className="ac-pts">{p.balance}</p>
          {expiry && <small>{expiry}.</small>}
          <div className="ac-tier"><p><b>{me.tier.name} member</b> <span>{tier.text}</span></p><div className="ac-bar" aria-hidden="true"><i style={{ width: `${tier.share * 100}%` }} /></div></div>
        </div>
        <div className="ac-code"><Qr text={memberQr(m.code)} label="Your member code" /><p><b>{m.code}</b><small>Show this at the counter to collect points and stamps.</small></p></div>
      </div>
      <nav className="ac-links" aria-label="My account">
        <Link href={active ? `/orders/${active.ref}` : '/orders'}><b>{active ? `Order ${pickupNo(active.ref)}` : 'Orders'}</b><span>{active ? STATUS[active.status] : 'What you ordered before'}</span></Link>
        <Link href="/me/perks"><b>Perks</b><span>What your points buy</span></Link>
        <Link href="/card"><b>Stamp card</b><span>{free ? 'A free drink is ready' : `${p.stamps} of ${p.stampGoal} stamps`}</span></Link>
        <Link href="/me/profile"><b>My details</b><span>Name, birthday, sign out</span></Link>
      </nav>
      {settings.birthdayPoints > 0 && <BirthdayReward state={me.birthday} />}
      <section><h2>Points</h2>
        <ul className="ac-items">
          {me.history.map((e, k) => (
            <li key={k}><span>{pointsText(e)}<small>{dayText(e.at)}{e.outlet && ` · ${e.outlet}`}</small></span><b>{e.points > 0 ? '+' : '−'}{Math.abs(e.points)}</b></li>
          ))}
        </ul>
        <small className="ac-foot">You get 1 point for every Rp{settings.earnRate.toLocaleString('id-ID')} once your order is collected. Points last {settings.expiryMonths} months.</small>
      </section>
    </div>
  )
}
