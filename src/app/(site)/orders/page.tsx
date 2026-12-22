import Link from 'next/link'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { requireMember } from '@/lib/auth'
import { dayText } from '@/lib/dates'
import { rp } from '@/lib/money'
import { isActive, itemsText, pickupNo, STATUS } from '@/lib/order-view'
import { loadMyOrders, type Order } from '@/lib/orders'

export const metadata = { title: 'Your orders · E+E' }

const Row = ({ o }: { o: Order }) => (
  <li>
    <Link href={`/orders/${o.ref}`} className="ac-row">
      <b className="ac-no">{pickupNo(o.ref)}</b>
      <span><span className="ac-t">{o.items.map((i) => (i.qty > 1 ? `${i.qty} × ` : '') + i.name).join(', ')}</span><small>{o.outlet.name} · {dayText(o.createdAt)} · {itemsText(o.items)} · {rp(o.total)}</small></span>
      <span className={`ac-tag s-${o.status}`}>{STATUS[o.status]}</span>
    </Link>
  </li>
)

export default async function OrdersPage() {
  const m = await requireMember('/orders')
  const orders = await loadMyOrders(m.userId)
  const open = orders.filter((o) => isActive(o.status)), past = orders.filter((o) => !isActive(o.status))
  return (
    <div className="wrap pgx acc">
      <LiveRefresh table="orders" filter={`member_id=eq.${m.userId}`} />
      <h1 className="sf">Your orders</h1>
      {open.length > 0 && <section><h2>Right now</h2><ul className="ac-list">{open.map((o) => <Row key={o.id} o={o} />)}</ul></section>}
      {past.length > 0 && <section><h2>Earlier</h2><ul className="ac-list">{past.map((o) => <Row key={o.id} o={o} />)}</ul></section>}
      {!orders.length && <div className="ac-empty"><p>You have not ordered online yet.</p><Link className="btn" href="/#outlets">See the menu <span className="ar">→</span></Link></div>}
    </div>
  )
}
