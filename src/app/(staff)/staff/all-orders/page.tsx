import Link from 'next/link'
import { RefundButton } from '@/components/office/RefundButton'
import { Shell } from '@/components/office/Shell'
import { OutletSelect } from '@/components/office/ui'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { clockId, shortDayId } from '@/lib/dates'
import { rp } from '@/lib/money'
import { requireManagement } from '@/lib/office'
import { loadAllOrders, type OrderFilter } from '@/lib/office-data'
import { orderTag, paidTag } from '@/lib/office-text'
import { pickupNo } from '@/lib/order-view'

export const metadata = { title: 'Pesanan · Manajemen E+E' }

const SHOW: [OrderFilter, string][] = [['all', 'Semua'], ['open', 'Berjalan'], ['completed', 'Selesai'], ['refund_due', 'Perlu refund']]
const SIZE = 50

export default async function AllOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, { staff, outlets } = await requireManagement()
  const show = SHOW.find(([k]) => k === q.show)?.[0] ?? 'all', outlet = outlets.find((o) => o.id === q.outlet) ?? null
  const before = typeof q.before === 'string' && !Number.isNaN(Date.parse(q.before)) ? q.before : undefined
  const { orders, refundDue } = await loadAllOrders({ outlet: outlet?.id ?? null, show, before, size: SIZE })
  const url = (more: Record<string, string>) => `/staff/all-orders?${new URLSearchParams({ ...(outlet && { outlet: outlet.id }), ...more })}`
  return (
    <Shell staff={staff} page="all-orders">
      <LiveRefresh table="orders" lost="Tidak ada koneksi. Daftar ini belum diperbarui." />
      <div className="hd">
        <h1>Pesanan</h1>
        <div className="tabs">{SHOW.map(([k, t]) => <Link key={k} href={url({ show: k })} aria-current={k === show ? 'page' : undefined}>{t}{k === 'refund_due' && refundDue > 0 && ` (${refundDue})`}</Link>)}</div>
        <OutletSelect outlets={outlets} value={outlet?.id ?? ''} all query={`show=${show}`} />
        <p>Staf outlet yang memproses pesanan. Refund dicatat di sini.</p>
      </div>
      <div className="scroll"><table>
        <thead><tr><th>No.</th><th className="hide">Outlet</th><th className="hide">Waktu</th><th>Pelanggan</th><th className="hide">Isi</th><th className="num hide">Total</th><th className="wide">Bayar</th><th>Status</th><th><span className="sr">Refund</span></th></tr></thead>
        <tbody>
          {orders.map((o) => { const t = orderTag(o), p = paidTag(o); return (
            <tr key={o.id}>
              <td><b>{pickupNo(o.ref)}</b></td><td className="hide nw">{o.outlet.name.replace('E+E ', '')}</td><td className="hide nw">{shortDayId(o.createdAt)}, {clockId(o.createdAt)}</td><td>{o.pickupName}<small className="only">{o.outlet.name.replace('E+E ', '')}, {shortDayId(o.createdAt)} {clockId(o.createdAt)}<br />{rp(o.total)}</small></td>
              <td className="hide">{o.items.map((i) => `${i.qty} ${i.name}`).join(', ')}</td><td className="num hide">{rp(o.total)}</td><td className="wide nw">{o.status === 'awaiting_payment' ? 'Belum' : o.status === 'cancelled' && o.paymentStatus === 'pending' ? 'Tidak dibayar' : o.status === 'refunded' ? 'Dikembalikan' : p.text}</td>
              <td><span className={`tag ${t.tone}`}>{t.text}</span></td><td className="num">{(o.status === 'completed' || o.refundDue) && <RefundButton order={o} />}</td>
            </tr>
          ) })}
          {!orders.length && <tr><td colSpan={9} className="mut">Tidak ada pesanan di sini.</td></tr>}
        </tbody>
      </table></div>
      {(before || orders.length === SIZE) && (
        <div className="end more">
          {before && <Link className="btn ln" href={url({ show })}>Terbaru</Link>}
          {orders.length === SIZE && <Link className="btn ln" href={url({ show, before: orders[SIZE - 1].createdAt })}>Lebih lama</Link>}
        </div>
      )}
    </Shell>
  )
}
