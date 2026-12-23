import Link from 'next/link'
import { FlipCard } from '@/components/member/FlipCard'
import { MemberCode } from '@/components/member/MemberCode'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { joinHref } from '@/components/site/nav'
import { SheetButton } from '@/components/site/Sheet'
import { Icon, Top } from '@/components/site/ui'
import { STAMP_CUPS } from '@/content/brand'
import { getMember } from '@/lib/auth'
import { dayText } from '@/lib/dates'
import { loadMe } from '@/lib/member-data'
import { loadSiteSettings } from '@/lib/site-data'

export const metadata = { title: 'Stamp card · E+E' }

export default async function CardPage() {
  const gate = await getMember(), m = gate.kind === 'member' ? gate.member : null
  const me = m && await loadMe(m), goal = me?.points.stampGoal ?? (await loadSiteSettings()).stampGoal
  const stamps = me?.points.stamps ?? 0, on = Math.min(stamps, goal), free = Math.floor(stamps / goal)
  return (
    <>
      {m && <LiveRefresh table="stamp_events" filter={`member_id=eq.${m.userId}`} />}
      <Top title="Stamp card" back={m ? '/me' : '/home'} />
      <div className="pad">
        <p className="ttl big">{!m ? (goal === 10 ? 'Ten cups, then one free' : `${goal} cups, then one free`) : free ? (free === 1 ? 'A free drink is ready' : `${free} free drinks are ready`) : `${on} of ${goal}`}</p>
        <p className="mut">{free ? 'Show your code at the counter to get it.' : `Buy ${goal === 10 ? 'ten' : goal} cups at the counter and the next one is free.`}</p>
        {goal === STAMP_CUPS.length && <FlipCard stamps={on} goal={goal} />}
        {m ? <SheetButton className="btn" title="My member code" label={<><Icon n="qr" />Show my code at the counter</>}><MemberCode m={m} /></SheetButton> : <Link className="btn" href={joinHref('/card')}>Log in or join</Link>}
        <h2 className="sec">How it works</h2>
        <p>Staff scan your code and add one stamp for each drink on the receipt. Online orders earn points, not stamps.</p>
        {me && <>
          <h2 className="sec">History</h2>
          {me.stampHistory.length ? <ul>{me.stampHistory.map((e, k) => <li className="link" key={k}><span><span>{e.kind === 'redeem' ? 'Free drink' : `${e.qty} ${e.qty === 1 ? 'stamp' : 'stamps'}`}<small>{dayText(e.at)} · {e.outlet}</small></span></span><b>{e.kind === 'redeem' ? '−' : '+'}{e.qty}</b></li>)}</ul> : <p className="mut">No stamps yet.</p>}
        </>}
      </div>
    </>
  )
}
