import Link from 'next/link'
import { SalesChart } from '@/components/office/SalesChart'
import { Shell } from '@/components/office/Shell'
import { OutletSelect } from '@/components/office/ui'
import { clockId, dayId, longDayId, monthId, shortDayId } from '@/lib/dates'
import { rp } from '@/lib/money'
import { requireManagement } from '@/lib/office'
import { loadInsights, loadPromos, type Range } from '@/lib/office-data'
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
  const range = RANGES.find(([k]) => k === q.range)?.[0] ?? '30d', outlet = outlets.find((o) => o.id === q.outlet) ?? null
  const [r, promos] = await Promise.all([loadInsights(outlet?.id ?? null, range), loadPromos()]), now = new Date().toISOString()
  const sold = r.online.orders > 0, first = r.daily[0]?.day, last = r.daily.at(-1)?.day
  const months = r.daily.length > 62, bars = months ? perMonth(r.daily) : r.daily
  const best = [...r.products].sort((a, b) => b.units - a.units).slice(0, 8)
  // Every outlet is in the list: one that sold nothing is the one to look at. One that closed keeps its sales, or they do not add up.
  const perOutlet = [...outlets, ...r.outlets.filter((x) => !outlets.some((o) => o.id === x.outlet)).map((x) => ({ id: x.outlet, name: x.outlet }))]
    .map((o) => ({ name: o.name, value: r.outlets.find((x) => x.outlet === o.id)?.revenue ?? 0 })).sort((a, b) => b.value - a.value)
  const kpi = [['Penjualan', shortRp(r.online.sales)], ['Pesanan selesai', numId(r.online.orders)], ['Rata-rata per pesanan', rp(r.online.avg)], ['Dibatalkan', `${numId(r.online.cancelRate * 100, 1)}%`], ['Belum selesai', numId(r.online.open)]]
  return (
    <Shell staff={staff} page="reports">
      <div className="hd">
        <h1>Laporan</h1>
        <div className="tabs">{RANGES.map(([k, t]) => <Link key={k} href={`/office/reports?range=${k}${outlet ? `&outlet=${outlet.id}` : ''}`} aria-current={k === range ? 'page' : undefined}>{t}</Link>)}</div>
        <OutletSelect outlets={outlets} value={outlet?.id ?? ''} all query={`range=${range}`} />
        {first && last && <p>Pesanan di aplikasi yang selesai, {(first.slice(0, 4) === last.slice(0, 4) ? shortDayId : dayId)(first)} sampai {dayId(last)}. Hari ini baru sampai pukul {clockId(now)}.</p>}
      </div>
      <dl className="kpi">{kpi.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>
      {!sold && <p className="empty">Belum ada pesanan yang selesai {outlet ? `di ${outlet.name}` : 'di semua outlet'}{range !== 'all' && ` dalam ${range === '7d' ? 7 : 30} hari terakhir`}. Grafik dan daftar terisi sendiri setelah pesanan pertama selesai.</p>}
      {sold && <>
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
        {!outlet && <section><h2>Penjualan per outlet</h2><Bars rows={perOutlet.map((o) => ({ ...o, text: shortRp(o.value) }))} /></section>}
        <section><h2>Paling banyak terjual</h2><Bars rows={best.map((p) => ({ name: p.name, value: p.units, text: `${numId(p.units)} item` }))} /></section>
        <section>
          <h2>Pemakaian promo</h2>
          {r.promos.length ? (
            <table>
              <thead><tr><th>Promo</th><th className="num">Pesanan</th><th className="num">Total potongan</th></tr></thead>
              <tbody>{r.promos.map((p) => <tr key={p.id ?? 0}><td>{p.id === null ? 'Harga khusus member' : promos.find((x) => x.id === p.id)?.name ?? p.name}</td><td className="num">{numId(p.orders)}</td><td className="num">{shortRp(p.discount)}</td></tr>)}</tbody>
            </table>
          ) : <p className="mut">Tidak ada promo yang terpakai.</p>}
        </section>
        <section>
          <h2>Member per tier</h2>
          <Bars rows={r.members.tiers.map((t) => ({ name: t.tier, value: t.count, text: numId(t.count) }))} />
          <p className="hint">Semua member, tidak tergantung outlet atau periode yang dipilih.</p>
          <p className="hint">{sold && `Dari member yang memesan di periode ini, ${numId(r.members.repeatRate * 100)}% memesan lebih dari sekali. `}Poin diberikan {numId(r.points.issued)}, ditukar {numId(r.points.redeemed)}.</p>
        </section>
        {sold && <>
          <section><h2>Penjualan per kategori</h2><Bars rows={r.categories.map((c) => ({ name: c.name, value: c.revenue, text: shortRp(c.revenue) }))} /><p className="hint">Harga item sebelum potongan promo.</p></section>
          <section>
            <h2>Sering dibeli bersama</h2>
            {r.pairs.length ? (
              <table>
                <thead><tr><th>Dua item dalam satu pesanan</th><th className="num">Pesanan</th></tr></thead>
                <tbody>{r.pairs.map((p) => <tr key={`${p.a}+${p.b}`}><td>{p.a} dan {p.b}</td><td className="num">{numId(p.count)}</td></tr>)}</tbody>
              </table>
            ) : <p className="mut">Belum ada pesanan yang berisi dua item berbeda.</p>}
          </section>
          <section>
            <h2>Favorit tiap tier</h2>
            {r.favouritesByTier.length ? (
              <table>
                <thead><tr><th>Tier saat memesan</th><th>Paling sering dibeli</th></tr></thead>
                <tbody>{r.favouritesByTier.map((t) => <tr key={t.tier}><td>{t.tier}</td><td>{t.products.join(', ')}</td></tr>)}</tbody>
              </table>
            ) : <p className="mut">Belum ada data.</p>}
          </section>
        </>}
      </div>
      {sold && <details className="more">
        <summary>Penjualan semua item</summary>
        <table>
          <thead><tr><th>Item</th><th className="num">Terjual</th><th className="num">Penjualan</th><th className="num">Bagian</th><th className="num hide">Ada di</th></tr></thead>
          <tbody>{r.products.map((p) => <tr key={p.id}><td>{p.name}</td><td className="num">{numId(p.units)}</td><td className="num">{rp(p.revenue)}</td><td className="num">{numId(p.share * 100, 1)}%</td><td className="num hide">{numId(p.frequency * 100, 1)}% pesanan</td></tr>)}</tbody>
        </table>
        <p className="hint">Penjualan dihitung dari harga item sebelum potongan promo. Bagian adalah porsi item itu dari seluruh penjualan item.</p>
      </details>}
    </Shell>
  )
}
