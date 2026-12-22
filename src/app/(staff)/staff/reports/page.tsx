import Link from 'next/link'
import { SalesChart } from '@/components/office/SalesChart'
import { Shell } from '@/components/office/Shell'
import { OutletSelect } from '@/components/office/ui'
import { clockId, dayId, longDayId, monthId } from '@/lib/dates'
import { rp } from '@/lib/money'
import { requireManagement } from '@/lib/office'
import { loadInsights, type Range } from '@/lib/office-data'
import { numId, perMonth, shortRp } from '@/lib/office-text'
import { jakartaDate } from '@/lib/slots'

export const metadata = { title: 'Laporan · Manajemen E+E' }

const RANGES: [Range, string][] = [['7d', '7 hari'], ['30d', '30 hari'], ['all', 'Semua']]

/** Horizontal bars. The number stands beside every bar, so there is nothing to look up. */
function Bars({ rows }: { rows: { name: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.length) return <p className="mut">Belum ada data.</p>
  return rows.map((r) => <div className="hb" key={r.name}><span>{r.name}</span><i style={{ width: `${(r.value / max) * 100}%` }} /><span>{r.text}</span></div>)
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, { staff, outlets } = await requireManagement()
  const range = RANGES.find(([k]) => k === q.range)?.[0] ?? '7d', outlet = outlets.find((o) => o.id === q.outlet) ?? null
  const r = await loadInsights(outlet?.id ?? null, range), now = new Date().toISOString()
  const months = r.daily.length > 62, bars = months ? perMonth(r.daily) : r.daily
  const best = [...r.products].sort((a, b) => b.units - a.units).slice(0, 8)
  const kpi = [['Penjualan', shortRp(r.online.sales)], ['Pesanan selesai', numId(r.online.orders)], ['Rata-rata per pesanan', rp(r.online.avg)], ['Dibatalkan', `${numId(r.online.cancelRate * 100, 1)}%`], ['Belum selesai', numId(r.online.open)]]
  return (
    <Shell staff={staff} page="reports">
      <div className="hd">
        <h1>Laporan</h1>
        <div className="tabs">{RANGES.map(([k, t]) => <Link key={k} href={`/staff/reports?range=${k}${outlet ? `&outlet=${outlet.id}` : ''}`} aria-current={k === range ? 'page' : undefined}>{t}</Link>)}</div>
        <OutletSelect outlets={outlets} value={outlet?.id ?? ''} all query={`range=${range}`} />
        <p>{r.daily.length ? `Pesanan di aplikasi yang selesai, ${dayId(r.daily[0].day)} sampai ${dayId(r.daily.at(-1)!.day)}. Hari ini baru sampai pukul ${clockId(now)}.` : 'Belum ada pesanan yang selesai.'}</p>
      </div>
      <dl className="kpi">{kpi.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>
      {bars.length > 0 && <>
        <h2>{months ? 'Penjualan per bulan' : 'Penjualan per hari'}</h2>
        <SalesChart bars={bars} months={months} today={months ? jakartaDate(new Date()).slice(0, 8) + '01' : jakartaDate(new Date())} />
        <details>
          <summary>Lihat sebagai tabel</summary>
          <table>
            <thead><tr><th>{months ? 'Bulan' : 'Hari'}</th><th className="num">Pesanan</th><th className="num">Penjualan</th></tr></thead>
            <tbody>{bars.toReversed().map((d) => <tr key={d.day}><td>{months ? monthId(d.day) : longDayId(d.day)}</td><td className="num">{numId(d.orders)}</td><td className="num">{rp(d.revenue)}</td></tr>)}</tbody>
          </table>
        </details>
      </>}
      <div className="g2">
        {!outlet && <section><h2>Penjualan per outlet</h2><Bars rows={r.outlets.map((o) => ({ name: outlets.find((x) => x.id === o.outlet)?.name ?? o.outlet, value: o.revenue, text: shortRp(o.revenue) }))} /></section>}
        <section><h2>Paling banyak terjual</h2><Bars rows={best.map((p) => ({ name: p.name, value: p.units, text: `${numId(p.units)} item` }))} /></section>
        <section>
          <h2>Pemakaian promo</h2>
          {r.promos.length ? (
            <table>
              <thead><tr><th>Promo</th><th className="num">Pesanan</th><th className="num">Total potongan</th></tr></thead>
              <tbody>{r.promos.map((p) => <tr key={p.id ?? 0}><td>{p.name ?? 'Harga khusus member'}</td><td className="num">{numId(p.orders)}</td><td className="num">{shortRp(p.discount)}</td></tr>)}</tbody>
            </table>
          ) : <p className="mut">Tidak ada promo yang terpakai.</p>}
        </section>
        <section>
          <h2>Member per tier</h2>
          <Bars rows={r.members.tiers.map((t) => ({ name: t.tier, value: t.count, text: numId(t.count) }))} />
          <p className="mut">{numId(r.members.repeatRate * 100)}% member yang memesan melakukannya lebih dari sekali. Poin diberikan {numId(r.points.issued)}, ditukar {numId(r.points.redeemed)}.</p>
        </section>
      </div>
    </Shell>
  )
}
