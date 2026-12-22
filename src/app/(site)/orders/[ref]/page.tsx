import Link from 'next/link'
import { notFound } from 'next/navigation'
import { OrderActions } from '@/components/orders/OrderActions'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { requireMember } from '@/lib/auth'
import { optionParts } from '@/lib/checkout'
import { clockText, dayText } from '@/lib/dates'
import { rp } from '@/lib/money'
import { isActive, pickupNo, pickupText, statusNote, trail, STATUS } from '@/lib/order-view'
import { loadMyOrder, type Order } from '@/lib/orders'

export const metadata = { title: 'Your order · E+E' }

function paidText(o: Order): string {
  if (o.paymentStatus === 'refunded') return o.total ? 'Refunded' : 'Points returned'
  if (!o.total) return 'Paid with points'
  if (o.payment === 'counter') return o.paymentStatus === 'paid' ? 'Paid at the counter' : isActive(o.status) ? 'Pay at the counter when you collect' : 'Not paid'
  return o.paymentStatus === 'paid' ? 'Paid online' : isActive(o.status) ? 'Not paid yet' : 'Not paid'
}

export default async function OrderPage({ params }: { params: Promise<{ ref: string }> }) {
  const ref = decodeURIComponent((await params).ref)
  const m = await requireMember(`/orders/${ref}`)
  const o = await loadMyOrder(m.userId, ref)
  if (!o) notFound()
  const active = isActive(o.status)
  return (
    <div className="wrap pgx acc">
      {active && <LiveRefresh table="orders" filter={`id=eq.${o.id}`} />}
      <Link href="/orders" className="ac-back">← All orders</Link>
      <div className="ac-hd">
        <div><p className="ac-k">Order number</p><h1 className="sf ac-big">{pickupNo(o.ref)}</h1></div>
        <div className="ac-now" role="status"><span className={`ac-tag s-${o.status}`}>{STATUS[o.status]}</span><p>{statusNote(o)}</p></div>
      </div>
      <ol className="ac-trail">
        {trail(o.status, o.events).map((s) => (
          <li key={s.status} className={(s.at ? 'ok' : '') + (s.now ? ' now' : '')} aria-current={s.now ? 'step' : undefined}><b>{s.label}</b>{s.at && <time dateTime={s.at}>{clockText(s.at)}</time>}</li>
        ))}
      </ol>
      <div className="ac-cols">
        <div>
          <section><h2>Pickup</h2>
            <dl className="ac-dl">
              <div><dt>Outlet</dt><dd>{o.outlet.name}</dd></div>
              <div><dt>When</dt><dd>{pickupText(o)}</dd></div>
              <div><dt>Name</dt><dd>{o.pickupName}</dd></div>
              <div><dt>Ordered</dt><dd>{dayText(o.createdAt)}, {clockText(o.createdAt)}</dd></div>
              <div><dt>Reference</dt><dd>{o.ref}</dd></div>
            </dl>
          </section>
        </div>
        <section><h2>What you ordered</h2>
          <ul className="ac-items">
            {o.items.map((i, k) => (
              <li key={k}><span>{i.qty} × {i.name}{optionParts(i).length > 0 && <small>{optionParts(i).join(' · ')}</small>}</span><b>{i.free ? `${i.pointsCost * i.qty} pts` : rp(i.unitPrice * i.qty)}</b></li>
            ))}
          </ul>
          <dl className="ac-dl ac-sum">
            <div><dt>Subtotal</dt><dd>{rp(o.subtotal)}</dd></div>
            {o.memberDiscount > 0 && <div><dt>Member price</dt><dd>−{rp(o.memberDiscount)}</dd></div>}
            {o.promo && <div><dt>{o.promo.name}</dt><dd>−{rp(o.promo.discount)}</dd></div>}
            {o.fee > 0 && <div><dt>Service fee</dt><dd>{rp(o.fee)}</dd></div>}
            <div className="tot"><dt>Total</dt><dd>{rp(o.total)}</dd></div>
            <div><dt>{paidText(o)}</dt>{o.pointsEarned > 0 && o.status === 'completed' && <dd>+{o.pointsEarned} pts</dd>}</div>
          </dl>
          <OrderActions orderRef={o.ref} payUrl={o.payUrl} canCancel={o.canCancel} again={!active && o.items.some((i) => !i.free)} />
        </section>
      </div>
    </div>
  )
}
