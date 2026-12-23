'use client'
import { useEffect, useRef, useState } from 'react'
import { setStatus } from '@/app/(staff)/staff/orders/actions'
import { clockId } from '@/lib/dates'
import { rp } from '@/lib/money'
import type { OfficeOrder } from '@/lib/office-data'
import { agoText, cancelText, choiceText, COLUMNS, officeError, paidTag, phoneText, serviceText } from '@/lib/office-text'
import { pickupNo } from '@/lib/order-view'
import { toast } from '@/lib/toast'
import { Confirm, useAct } from './ui'

/** The open orders of one outlet, one column per step. */
export function Board({ orders, now }: { orders: OfficeOrder[]; now: string }) {
  const [first] = useState(() => new Set(orders.map((o) => o.id))) // what came in later slides in
  return (
    <div className="board">
      {COLUMNS.map((c) => {
        const own = orders.filter((o) => o.status === c.status)
        return (
          <section key={c.status} className="col" aria-label={c.title}>
            <h2>{c.title}<span>{own.length}</span></h2>
            {own.map((o) => <Card key={o.id} o={o} step={c} now={now} fresh={c.status === 'received' && !first.has(o.id)} />)}
            {!own.length && <p className="none">Kosong</p>}
          </section>
        )
      })}
    </div>
  )
}

/** Says which orders came in since the page was opened, on both pages of outlet staff. Shows nothing itself. */
export function NewOrders({ orders }: { orders: { id: string; ref: string; name: string }[] }) {
  const seen = useRef(new Set(orders.map((o) => o.id)))
  useEffect(() => {
    const fresh = orders.filter((o) => !seen.current.has(o.id))
    if (!fresh.length) return
    fresh.forEach((o) => seen.current.add(o.id))
    toast(fresh.length > 1 ? `${fresh.length} pesanan baru` : `Pesanan baru ${pickupNo(fresh[0].ref)} dari ${fresh[0].name}`, 6000)
  }, [orders])
  return null
}

function Card({ o, step, now, fresh }: { o: OfficeOrder; step: (typeof COLUMNS)[number]; now: string; fresh: boolean }) {
  const { act, busy, error, setError } = useAct()
  const [asking, setAsking] = useState<'' | 'pay' | 'cancel'>('')
  const [receipt, setReceipt] = useState('')
  const no = pickupNo(o.ref), tag = paidTag(o), refuse = o.status === 'received'
  const unpaid = step.to === 'completed' && o.payment === 'counter' && o.paymentStatus === 'pending'
  const open = useRef(false)
  useEffect(() => { open.current = !!asking })
  useEffect(() => () => { if (open.current) toast(`Pesanan ${no} sudah diubah dari perangkat lain.`, 5000) }, [no]) // the question goes away with the card, so say why
  const ask = (what: typeof asking) => { setError(''); setAsking(what) }
  const go = (to: string, said: string, no?: string) => act(async () => {
    const r = await setStatus(o.id, to, no)
    if (!r.ok && r.error === 'invalid_transition') toast(officeError(r.error), 4000) // this card is about to move or go, and its own message with it
    return r
  }, () => { setAsking(''); toast(said) })
  const next = () => (unpaid ? ask('pay') : go(step.to, step.to === 'completed' ? `Pesanan ${no} selesai` : `Pesanan ${no}: ${COLUMNS.find((c) => c.status === step.to)!.title.toLowerCase()}`))
  return (
    <article className={fresh ? 'card new' : 'card'} aria-label={`Pesanan ${no}`}>
      <div className="top"><b className="no">{no}</b><span className="sm mut">{agoText(o.createdAt, now)}</span></div>
      <p><b>{o.pickupName}</b> <span className="mut sm nw">{phoneText(o.pickupPhone)}</span><br />{serviceText(o)}, {o.pickupAt ? <b className="nw">ambil {clockId(o.pickupAt)}</b> : 'secepatnya'}</p>
      <ul>
        {o.items.map((i, k) => (
          <li key={k}><b>{i.qty}</b><div>{i.name}{choiceText(i.options) && <small>{choiceText(i.options)}</small>}{i.free && <small>Gratis, ditukar {i.pointsCost * i.qty} poin</small>}{i.note && <p className="note">{i.note}</p>}</div></li>
        ))}
      </ul>
      <div className="pay"><span className={`tag ${tag.tone}`}>{tag.text}</span><b>{rp(o.total)}</b>{o.promo && <span className="sm mut">{o.promo.name}, hemat {rp(o.promo.discount)}</span>}</div>
      {!asking && <p className="err" role="alert">{error}</p>}
      <button className="btn" disabled={busy} onClick={next}>{unpaid ? 'Sudah diambil dan lunas' : step.next}</button>
      <button className="tx" disabled={busy} onClick={() => ask('cancel')}>{refuse ? 'Tolak' : 'Batalkan'}</button>
      {asking === 'pay' && (
        <Confirm title={`Terima ${rp(o.total)}?`} yes="Sudah dibayar" busy={busy} error={error} onClose={() => setAsking('')} onYes={() => go('completed', `Pesanan ${no} selesai dan lunas`, receipt)}>
          <p>Pesanan {no} atas nama {o.pickupName} dibayar di kasir. Setelah ini pesanan selesai dan poinnya masuk.</p>
          <label>Nomor struk kasir <small>(boleh dikosongkan)</small><input value={receipt} maxLength={40} autoComplete="off" onChange={(e) => setReceipt(e.target.value)} /></label>
        </Confirm>
      )}
      {asking === 'cancel' && (
        <Confirm title={`${refuse ? 'Tolak' : 'Batalkan'} pesanan ${no}?`} yes={refuse ? 'Tolak pesanan' : 'Batalkan pesanan'} bad busy={busy} error={error} onClose={() => setAsking('')} onYes={() => go('cancelled', `Pesanan ${no} dibatalkan${o.paymentStatus === 'paid' && o.total ? '. Refund-nya diurus manajemen' : ''}`)}>
          <p>{cancelText(o)}</p>
        </Confirm>
      )}
    </article>
  )
}
