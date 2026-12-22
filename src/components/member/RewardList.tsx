'use client'
/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { requestRedemption } from '@/app/(site)/me/actions'
import { useAddToBag } from '@/components/menu/useAddToBag'
import { errorMessage } from '@/lib/errors'
import { placeholderImage } from '@/lib/home-data'
import { redemptionQr } from '@/lib/qr'
import type { Reward } from '@/lib/rewards'
import { Qr } from './Qr'

type Outlet = { id: string; name: string }

export function OutletPick({ outlets, value }: { outlets: Outlet[]; value: string }) {
  const router = useRouter()
  return (
    <label className="ac-pick">Outlet
      <select value={value} onChange={(e) => router.push(`/me/perks?outlet=${e.target.value}`)}>{outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
    </label>
  )
}

/** What points buy: put it in an order, or show a code to the cashier. */
export function RewardList({ outlet, items, balance, code, pts }: { outlet: Outlet; items: Reward[]; balance: number; code: string; pts: Record<number, number> }) {
  const router = useRouter()
  const bag = useAddToBag({ outlet: outlet.id, member: { balance }, pts })
  const box = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState<{ id: string; name: string; points: number; before: number } | null>(null)
  const [message, setMessage] = useState('')
  const [pending, start] = useTransition()

  const counter = (i: Reward) => start(async () => {
    setMessage('')
    const r = await requestRedemption(outlet.id, i.id).catch(() => ({ ok: false as const, error: '' }))
    if (!r.ok) { setMessage(errorMessage(r.error)); return }
    setShown({ id: r.requestId, name: i.name, points: r.points, before: balance })
    box.current?.showModal()
  })
  const order = (i: Reward) => {
    if (i.groups.length) router.push(i.panel ? `/menu/${outlet.id}?drink=${i.id}` : `/menu/${outlet.id}/${i.id}`)
    else bag.redeemOne(i, {})
  }
  // The page reloads its data when the cashier confirms, so a lower balance means it is done.
  const done = !!shown && balance < shown.before

  return (
    <>
      <p className="ac-msg bad" role="alert">{message}</p>
      <ul className="ac-rw">
        {items.map((i) => {
          const r = bag.redeem(i), can = r.kind === 'ok'
          return (
            <li key={i.id} className={can ? '' : 'no'}>
              <img src={i.img ?? placeholderImage(i.name)} alt="" loading="lazy" />
              <div><b>{i.name}</b><span>{i.pts} points</span>{r.kind === 'short' && <small>{r.need} more to go</small>}</div>
              {can && <div className="ac-rb"><button className="btn" onClick={() => order(i)}>Order it</button><button className="btn al" disabled={pending} onClick={() => counter(i)}>Use at the counter</button></div>}
            </li>
          )
        })}
      </ul>
      <dialog ref={box} className="ac-dlg" aria-labelledby="rw-h" onClose={() => setShown(null)}>
        {shown && (done
          ? <><h2 id="rw-h">Enjoy your {shown.name}</h2><p>{shown.points} points used. You have {balance} left.</p></>
          : <><h2 id="rw-h">{shown.name}</h2><Qr text={redemptionQr(code, shown.id)} label="Code for the cashier" /><p>Show this to the cashier at {outlet.name}. The {shown.points} points only leave when they confirm it. The code works for one day.</p></>)}
        <form method="dialog"><button className="btn al">Close</button></form>
      </dialog>
    </>
  )
}
