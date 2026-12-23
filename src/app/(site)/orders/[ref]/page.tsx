import { notFound } from 'next/navigation'
import { OrderActions } from '@/components/orders/OrderActions'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { Disc, Icon, Photo, Top } from '@/components/site/ui'
import { requireMember } from '@/lib/auth'
import { optionParts } from '@/lib/checkout'
import { clockText, dayText } from '@/lib/dates'
import { rp } from '@/lib/money'
import { isActive, pickupNo, pickupText, STAGES, stageOf, STATUS, statusNote } from '@/lib/order-view'
import { loadMyOrder, type Order } from '@/lib/orders'
import { loadOutlets, loadProducts } from '@/lib/site-data'
import { orderMinutes } from '@/lib/stores'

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
  const [o, outlets, products] = await Promise.all([loadMyOrder(m.userId, ref), loadOutlets(), loadProducts()])
  if (!o) notFound()
  const active = isActive(o.status), stage = stageOf(o.status), used = o.items.reduce((n, i) => n + i.pointsCost * i.qty, 0)
  return (
    <>
      {active && <LiveRefresh table="orders" filter={`id=eq.${o.id}`} />}
      <Top title="Order details" back="/orders" />
      <section className="pnt">
        <p>Pickup number</p><p className="no">{pickupNo(o.ref)}</p>
        <div className="say" role="status"><p>{stage === null && <b>{STATUS[o.status]}. </b>}{statusNote(o, await orderMinutes(o, outlets, products))}</p></div>
        {(stage !== null || active) && (
          <ol className="steps">
            {STAGES.map((t, k) => {
              const done = stage !== null && k <= stage
              return <li key={t} className={(done ? 'dn' : '') + (k === stage ? ' now' : '')} aria-current={k === stage ? 'step' : undefined}><Disc n={done ? k + 1 : 0} />{t}</li>
            })}
          </ol>
        )}
      </section>
      <div className="pad">
        <div className="link"><span><Icon n="pin" /><span><b>{o.outlet.name}</b><small>{outlets.find((x) => x.id === o.outlet.id)?.short_name}</small></span></span></div>
        <div className="link"><span><Icon n={o.service === 'dine_in' ? 'seat' : 'bag'} /><span><b>{pickupText(o)}</b><small>For {o.pickupName}</small></span></span></div>
        <ul>
          {o.items.map((i, k) => (
            <li className="ln1" key={k}>
              <Photo src={products.find((p) => p.id === i.productId)?.image_path} />
              <span><b>{i.name}</b><small>{optionParts(i).join(', ')}</small></span>
              <span className="r">{i.free ? <span className="tag">{i.pointsCost * i.qty} points</span> : rp(i.unitPrice * i.qty)}<small>x {i.qty}</small></span>
            </li>
          ))}
        </ul>
        <div className="sums">
          {o.subtotal !== o.total && <div><span>Subtotal</span><span>{rp(o.subtotal)}</span></div>}
          {o.memberDiscount > 0 && <div className="cut"><span>Member price</span><span>−{rp(o.memberDiscount)}</span></div>}
          {o.promo && <div className="cut"><span>{o.promo.name}</span><span>−{rp(o.promo.discount)}</span></div>}
          {used > 0 && <div><span>Free items</span><span>{used} points</span></div>}
          {o.fee > 0 && <div><span>Service fee</span><span>{rp(o.fee)}</span></div>}
          <div className="t"><span>Total</span><span className="ttl">{rp(o.total)}</span></div>
          <div className="mut sm"><span>Payment</span><span>{paidText(o)}</span></div>
          <div className="mut sm"><span>Ordered</span><span>{dayText(o.createdAt)}, {clockText(o.createdAt)}</span></div>
          <div className="mut sm"><span>Order reference</span><span>{o.ref}</span></div>
        </div>
        <OrderActions orderRef={o.ref} payUrl={o.payUrl} canCancel={o.canCancel} again={!active && o.items.some((i) => !i.free)} />
      </div>
    </>
  )
}
