/* eslint-disable @next/next/no-img-element */
import { Qr } from '@/components/member/Qr'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { LOGO, STAMP_CUPS, STAMP_CUPS_WIDTH } from '@/content/home'
import { requireMember } from '@/lib/auth'
import { dayText } from '@/lib/dates'
import { loadMe } from '@/lib/member-data'
import { memberQr } from '@/lib/qr'

export const metadata = { title: 'Stamp card · E+E' }

export default async function CardPage() {
  const m = await requireMember('/card')
  const { points: { stamps, stampGoal: goal }, stampHistory } = await loadMe(m)
  const cur = Math.min(stamps, goal), free = Math.floor(stamps / goal), left = goal - cur
  return (
    <div className="wrap pgx acc ac-narrow">
      <LiveRefresh table="stamp_events" filter={`member_id=eq.${m.userId}`} />
      <h1 className="sf">Stamp card</h1>
      {goal === STAMP_CUPS.length && (
        <div className="lc-card ac-card" role="img" aria-label={`${cur} of ${goal} stamps`}><div className="lc-face">
          <span className="lc-cnt"><b>{cur}</b> / {goal}</span><img className="lc-mlogo" src={LOGO} alt="" />
          <div className="lc-cups">{STAMP_CUPS.map((c, i) => <span key={i} className={'lc-cup' + (i < cur ? ' on' : '')} style={{ width: `${((c.w / STAMP_CUPS_WIDTH) * 100).toFixed(2)}%` }}><img src={i < cur ? c.on : c.src} alt="" style={{ width: '100%' }} /></span>)}</div>
        </div></div>
      )}
      <p className="ac-lead"><b>{free ? (free === 1 ? 'A free drink is ready.' : `${free} free drinks are ready.`) : `${left} more ${left === 1 ? 'drink' : 'drinks'} to a free one.`}</b> {free ? 'Show your code at the counter.' : 'Every drink you buy at the counter adds a stamp.'}</p>
      <div className="ac-code ac-wide"><Qr text={memberQr(m.code)} label="Your member code" /><p><b>{m.code}</b><small>Staff scan this after you pay.</small></p></div>
      <section><h2>History</h2>
        {stampHistory.length ? (
          <ul className="ac-items">
            {stampHistory.map((e, k) => <li key={k}><span>{e.kind === 'redeem' ? 'Free drink' : `${e.qty} ${e.qty === 1 ? 'stamp' : 'stamps'}`}<small>{dayText(e.at)} · {e.outlet}</small></span><b>{e.kind === 'redeem' ? '−' : '+'}{e.qty}</b></li>)}
          </ul>
        ) : <p>No stamps yet.</p>}
        <small className="ac-foot">{goal} stamps are one free drink. The card works at every E+E outlet, and each receipt counts once.</small>
      </section>
    </div>
  )
}
