'use client'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { useCountUp } from './useCountUp'

type Props = { greeting: string; first: string; tier: string; balance: number; stamps: number; goal: number }

/** The strip above the hero for a signed-in member: greeting, points, and how close the next free drink is. */
export function MemberBar({ greeting, first, tier, balance, stamps, goal }: Props) {
  const router = useRouter()
  const root = useRef<HTMLElement>(null)
  useCountUp(root)
  const left = Math.max(0, goal - stamps)
  return (
    <section className="a-mb" ref={root}><div className="e-w"><div className="a-mbi">
      <div className="a-mbl">
        <div className="e-k">{greeting}, {first} · {tier}</div>
        <div className="a-cr"><b className="m-ct" data-to={balance}>{balance}</b><span>pts<br />E+E credit</span></div>
      </div>
      <div className="a-mbm">
        <div className="a-pt">
          <div className="a-ptb"><i className="a-ptf" style={{ '--w': Math.min(1, stamps / goal) } as React.CSSProperties} /></div>
          <p className="a-ptt">{left === 0 ? 'Your free drink is ready at the counter.' : `${left} more ${left === 1 ? 'stamp' : 'stamps'} to your free drink.`}</p>
        </div>
      </div>
      <div className="a-mba">
        <button className="btn" onClick={() => router.push('/me')}><span className="a-qi" aria-hidden="true" />Scan</button>
        <button className="btn al" onClick={() => document.getElementById('outlets')?.scrollIntoView()}>Order</button>
      </div>
    </div></div></section>
  )
}
