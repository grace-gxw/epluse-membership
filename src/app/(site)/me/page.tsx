/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { MemberCode } from '@/components/member/MemberCode'
import { SheetButton } from '@/components/site/Sheet'
import { Disc, Icon } from '@/components/site/ui'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { LOGO, STAMP_CUPS } from '@/content/brand'
import { getMember } from '@/lib/auth'
import { dayText } from '@/lib/dates'
import { loadMe } from '@/lib/member-data'
import { pointsText, tierProgress, tierQuarters, waiting } from '@/lib/rewards'
import { loadSiteSettings } from '@/lib/site-data'
import JoinPage from '../join/page'
import { signOut } from './actions'

export const metadata = { title: 'Me · E+E' }

export default async function MePage() {
  const gate = await getMember()
  if (gate.kind === 'needs_profile') redirect('/join/profile?next=/me')
  if (gate.kind === 'anon') return <JoinPage searchParams={Promise.resolve({ next: '/me' })} />
  const m = gate.member
  const [me, settings] = await Promise.all([loadMe(m), loadSiteSettings()])
  const p = me.points, tier = tierProgress(p.lifetime, settings.tiers), at = settings.tiers.findIndex(([n]) => n === me.tier.name)
  const free = Math.floor(p.stamps / p.stampGoal), rest = p.stampGoal - p.stamps
  return (
    <div className="pad me">
      <LiveRefresh table="points_ledger" filter={`member_id=eq.${m.userId}`} />
      <div className="row sp"><h1>{m.name}</h1><SheetButton className="ic" title="My member code" name="Show my member code" label={<Icon n="qr" />}><MemberCode m={m} /></SheetButton></div>
      <Link className="tier" href="/me/tier">
        <img className="logo" src={LOGO} width={92} height={33} alt="" />
        <span className="row"><Disc n={tierQuarters(at, settings.tiers.length)} /><b>{me.tier.name}</b></span>
        <span className="sm">{tier.text}</span>
        <span className="trk"><i style={{ width: `${tier.share * 100}%` }} /></span>
        <span className="row sp sm"><span>{p.lifetime} lifetime points</span><span className="row go">View my tier <Icon n="next" /></span></span>
      </Link>
      <h2 className="sec">My account</h2>
      <div className="acc">
        <Link href="/me/rewards"><span>Points <Icon n="star" /></span><b className="ttl">{p.balance}</b></Link>
        <Link href="/me/rewards?tab=mine"><span>Rewards <Icon n="gift" /></span><b className="ttl">{waiting(p.stamps, p.stampGoal, me.birthday, settings.birthdayPoints)}</b></Link>
      </div>
      <Link className="ban" href="/card">
        <span className="grow"><b>{free ? (free === 1 ? 'A free drink is ready' : `${free} free drinks are ready`) : `${rest} ${rest === 1 ? 'stamp' : 'stamps'} to a free drink`}</b>
          {p.stampGoal === STAMP_CUPS.length && <span className="cups">{STAMP_CUPS.map((c, i) => <img key={c.src} src={i < p.stamps ? c.on : c.src} alt="" />)}</span>}</span><Icon n="next" />
      </Link>
      <SheetButton className="link" title="Points history" label={<>Points history<Icon n="next" /></>}>
        {me.history.length ? (
          <ul>{me.history.map((e, k) => <li className="link" key={k}><span><span>{pointsText(e)}<small>{dayText(e.at)}{e.outlet && ` · ${e.outlet}`}</small></span></span><b>{e.points > 0 ? '+' : '−'}{Math.abs(e.points)}</b></li>)}</ul>
        ) : <p>No points yet.</p>}
        <p className="mut sm how">You get 1 point for every Rp{settings.earnRate.toLocaleString('id-ID')} once your order is collected. Points last {settings.expiryMonths} months.</p>
      </SheetButton>
      <Link className="link" href="/me/profile">Profile and birthday<Icon n="next" /></Link>
      <Link className="link" href="/privacy">Privacy<Icon n="next" /></Link>
      <form action={signOut}><button className="link">Log out<Icon n="next" /></button></form>
    </div>
  )
}
