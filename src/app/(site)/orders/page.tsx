import Link from 'next/link'
import { AgainButton } from '@/components/orders/AgainButton'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { joinHref } from '@/components/site/nav'
import { Tabs } from '@/components/site/Sheet'
import { Disc, Photo } from '@/components/site/ui'
import { getMember } from '@/lib/auth'
import { dayText } from '@/lib/dates'
import { fileMode } from '@/lib/file-data'
import { rp } from '@/lib/money'
import { isActive, itemsText, pickupNo, stageOf, STATUS } from '@/lib/order-view'
import { loadMyOrders, type Order } from '@/lib/orders'
import { loadProducts } from '@/lib/site-data'

export const metadata = { title: 'Your orders · E+E' }

const Empty = ({ title, text, href, label }: { title: string; text: string; href: string; label: string }) => (
  <div className="empty"><p className="ttl">{title}</p><p className="mut">{text}</p><Link className="btn" href={href}>{label}</Link></div>
)

export default async function OrdersPage() {
  const [gate, products] = await Promise.all([getMember(), loadProducts()])
  const m = gate.kind === 'member' ? gate.member : null
  const orders = m ? await loadMyOrders(m.userId) : []
  const list = (own: Order[]) => own.map((o) => {
    const stage = stageOf(o.status), again = !isActive(o.status) && o.items.some((i) => !i.free)
    return (
      <article className="box ord" key={o.id}>
        <Link href={`/orders/${o.ref}`}>
          <span className="row sp"><b>{o.outlet.name}</b><span className="st">{isActive(o.status) && <Disc n={(stage ?? -1) + 1} />}{STATUS[o.status]}</span></span>
          <span className="mut sm">{dayText(o.createdAt)} · No. {pickupNo(o.ref)}</span>
          <span className="th">
            {o.items.slice(0, 3).map((i, k) => <Photo key={k} src={products.find((p) => p.id === i.productId)?.image_path} />)}
            <span className="grow r">{rp(o.total)}<br /><span className="mut sm">{itemsText(o.items)}</span></span>
          </span>
          <span className="vh">{o.items.map((i) => i.name).join(', ')}</span>
        </Link>
        {again && <AgainButton orderRef={o.ref} className="btn ln">Order again</AgainButton>}
      </article>
    )
  })
  const open = orders.filter((o) => isActive(o.status)), past = orders.filter((o) => !isActive(o.status))
  return (
    <>
      {m && <LiveRefresh table="orders" filter={`member_id=eq.${m.userId}`} />}
      <div className="mh"><h1>Orders</h1></div>
      <div className="pad">
        {!m ? <Empty title="Your orders in one place" text={fileMode ? 'Ordering opens soon.' : 'Log in to follow an order and to order again with one tap.'} href={joinHref('/orders')} label="Log in or join" />
          : (
            <Tabs names={['In progress', 'Completed']} panels={[
              open.length ? list(open) : <Empty key="open" title="Nothing brewing yet" text="Your next order shows its progress here." href="/menu" label="Start an order" />,
              past.length ? list(past) : <Empty key="past" title="No orders yet" text="What you ordered before is kept here." href="/menu" label="Start an order" />,
            ]} />
          )}
      </div>
    </>
  )
}
