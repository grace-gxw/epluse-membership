'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { requestRedemption } from '@/app/(site)/me/actions'
import { ItemSheet } from '@/components/menu/ItemSheet'
import { useAddToBag } from '@/components/menu/useAddToBag'
import { Sheet } from '@/components/site/Sheet'
import { Photo } from '@/components/site/ui'
import { errorMessage } from '@/lib/errors'
import { redemptionQr } from '@/lib/qr'
import type { Reward } from '@/lib/rewards'
import { toast } from '@/lib/toast'
import { Qr } from './Qr'

/** What points buy at one store: put it in an order, or show a code to the cashier. */
export function RewardList({ outlet, items, balance, code, pts }: { outlet: { id: string; name: string }; items: Reward[]; balance: number; code: string; pts: Record<number, number> }) {
  const router = useRouter()
  const ctx = { outlet: outlet.id, member: { balance }, pts }, bag = useAddToBag(ctx)
  const [picked, setPicked] = useState<Reward | null>(null)
  const [choosing, setChoosing] = useState(false) // the panel with the choices of a drink
  const [shown, setShown] = useState<{ id: string; points: number; before: number } | null>(null)
  const [pending, start] = useTransition()

  const close = () => { setPicked(null); setShown(null); setChoosing(false) }
  const inBag = () => { close(); router.push(`/menu/${outlet.id}`) }
  const order = (i: Reward) => {
    if (i.groups.length) { setChoosing(true); return }
    const problem = bag.redeemOne(i, {})
    if (problem) toast(problem, 3000); else inBag()
  }
  const counter = (i: Reward) => start(async () => {
    const r = await requestRedemption(outlet.id, i.id).catch(() => ({ ok: false as const, error: '' }))
    if (r.ok) setShown({ id: r.requestId, points: r.points, before: balance }); else toast(errorMessage(r.error), 4000)
  })
  // The page reloads its data when the cashier confirms, so a lower balance means it is done.
  const done = !!shown && balance < shown.before

  return (
    <>
      {bag.left < balance && <p className="note how">{balance - bag.left} of your points are for items in your bag.</p>}
      <ul className="gr">
        {items.map((i) => {
          const r = bag.redeem(i)
          return <li key={i.id}><Photo src={i.img} /><b>{i.name}</b><button type="button" className="btn" disabled={r.kind !== 'ok'} aria-haspopup="dialog" aria-label={r.kind === 'short' ? undefined : `Redeem ${i.name} for ${i.pts} points`} onClick={() => setPicked(i)}>{r.kind === 'short' ? `${r.need} more points` : `Redeem for ${i.pts}`}</button></li>
        })}
      </ul>
      {picked && (
        <Sheet title={picked.name} onClose={close} foot={shown
          ? <button type="button" className="btn" onClick={close}>{done ? 'Done' : 'Close'}</button>
          : <div className="stack"><button type="button" className="btn" onClick={() => order(picked)}>Add to my bag</button><button type="button" className="btn ln" disabled={pending} onClick={() => counter(picked)}>Use at the counter</button></div>}>
          {!shown ? <p>One {picked.name} for {picked.pts} points. You have {bag.left}.</p>
            : done ? <div className="c" role="status"><p className="ttl">Enjoy your {picked.name}</p><p className="mut how">{shown.points} points used. You have {balance} left.</p></div>
            : <div className="c"><p className="mut">Show this to the cashier at {outlet.name}.</p><Qr text={redemptionQr(code, shown.id)} label="Code for the cashier" /><p>The {shown.points} points only leave when the cashier confirms. The code works for one day.</p></div>}
        </Sheet>
      )}
      {picked && choosing && <ItemSheet m={picked} ctx={ctx} free onClose={() => setChoosing(false)} onDone={inBag} />}
    </>
  )
}
