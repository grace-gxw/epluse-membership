import Link from 'next/link'
import { Board, NewOrders } from '@/components/office/Board'
import { Shell } from '@/components/office/Shell'
import { StockButton } from '@/components/office/StockButton'
import { OutletSelect } from '@/components/office/ui'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { clockId, shortDayId } from '@/lib/dates'
import { rp } from '@/lib/money'
import { counterTitle, requireCounter } from '@/lib/office'
import { loadBoard, loadOutletHistory, loadStock } from '@/lib/office-data'
import { orderTag } from '@/lib/office-text'
import { pickupNo } from '@/lib/order-view'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export const generateMetadata = async ({ searchParams }: Props) => counterTitle('Pesanan', (await searchParams).outlet)

export default async function StaffOrdersPage({ searchParams }: Props) {
  const q = await searchParams
  const { staff, outlets, outlet } = await requireCounter(q.outlet)
  if (!outlet) return <Shell staff={staff} page="orders"><p>Akun ini belum punya outlet. Minta manajemen menambahkannya.</p></Shell>
  const past = q.show === 'history', here = outlets.length > 1 ? `outlet=${outlet.id}` : ''
  const [board, stock, history] = await Promise.all([loadBoard(outlet.id), loadStock(outlet.id), past ? loadOutletHistory(outlet.id) : []])
  const out = board.soldOut
  return (
    <Shell staff={staff} page="orders" outlet={outlet}>
      <LiveRefresh table="orders" filter={`outlet_id=eq.${outlet.id}`} lost="Tidak ada koneksi. Pesanan baru belum terlihat sampai tersambung lagi." hidden />
      <NewOrders key={`new-${outlet.id}`} orders={board.orders.filter((o) => o.status === 'received').map((o) => ({ id: o.id, ref: o.ref, name: o.pickupName }))} />
      <div className="hd">
        <h1>Pesanan</h1>
        {outlets.length > 1 && <OutletSelect outlets={outlets} value={outlet.id} query={past ? 'show=history' : ''} />}
        <StockButton key={outlet.id} outlet={outlet} stock={stock} />
        <div className="tabs">
          <Link href={`/staff/orders?${here}`} aria-current={past ? undefined : 'page'}>Berjalan</Link>
          <Link href={`/staff/orders?show=history&${here}`} aria-current={past ? 'page' : undefined}>Riwayat</Link>
        </div>
        {out.length > 0 && <p>Sedang habis: {out.length > 4 ? `${out.length} item` : out.map((s) => s.name).join(', ')}</p>}
      </div>
      {!past ? <Board key={outlet.id} orders={board.orders} now={new Date().toISOString()} /> : (
        <div className="scroll"><table>
          <thead><tr><th>No.</th><th className="hide">Waktu</th><th>Pelanggan</th><th className="hide">Isi</th><th className="num">Total</th><th>Status</th></tr></thead>
          <tbody>
            {history.map((o) => { const t = orderTag(o); return (
              <tr key={o.id}><td><b>{pickupNo(o.ref)}</b></td><td className="hide nw">{shortDayId(o.createdAt)}, {clockId(o.createdAt)}</td><td>{o.pickupName}</td><td className="hide">{o.items.map((i) => `${i.qty} ${i.name}`).join(', ')}</td><td className="num">{rp(o.total)}</td><td><span className={`tag ${t.tone}`}>{t.text}</span></td></tr>
            ) })}
            {!history.length && <tr><td colSpan={6} className="mut">Belum ada pesanan selesai dalam tujuh hari terakhir.</td></tr>}
          </tbody>
        </table></div>
      )}
    </Shell>
  )
}
