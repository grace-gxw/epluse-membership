import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shell } from '@/components/office/Shell'
import { OutletSelect } from '@/components/office/ui'
import { clockId, dayId } from '@/lib/dates'
import { rp } from '@/lib/money'
import { requireManagement } from '@/lib/office'
import { loadCatalogue, loadProduct } from '@/lib/office-data'
import { numId } from '@/lib/office-text'

export const metadata = { title: 'Riwayat harga · Manajemen E+E' }

export default async function ProductHistoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, q, { staff, outlets }] = await Promise.all([params, searchParams, requireManagement()])
  const outlet = outlets.find((o) => o.id === q.outlet) ?? outlets[0]
  const item = (await loadCatalogue(outlet.id)).products.find((p) => String(p.id) === id)
  if (!item) notFound()
  const { units, revenue, prices } = await loadProduct(item.id, outlet.id)
  return (
    <Shell staff={staff} page="catalogue">
      <div className="hd">
        <h1>{item.name}</h1>
        <OutletSelect outlets={outlets} value={outlet.id} />
        <Link className="btn ln" href={`/office/catalogue?outlet=${outlet.id}`}>Kembali ke katalog</Link>
        <p>{item.price === null || item.kind === 'display' ? 'Item ini tidak dijual.' : `Harga sekarang ${rp(item.price)}.`} Terjual {numId(units)} di aplikasi, senilai {rp(revenue)}.</p>
      </div>
      <h2>Riwayat harga</h2>
      <table>
        <thead><tr><th>Waktu</th><th className="num">Dari</th><th className="num">Menjadi</th><th style={{ paddingLeft: 24 }}>Oleh</th></tr></thead>
        <tbody>
          {prices.map((p) => <tr key={p.at}><td>{dayId(p.at)}, {clockId(p.at)}</td><td className="num">{p.from === null ? '' : rp(p.from)}</td><td className="num">{rp(p.to)}</td><td style={{ paddingLeft: 24 }}>{p.by ?? 'Akun yang sudah dihapus'}</td></tr>)}
          {!prices.length && <tr><td colSpan={4} className="mut">Harganya belum pernah diubah di {outlet.name}.</td></tr>}
        </tbody>
      </table>
    </Shell>
  )
}
