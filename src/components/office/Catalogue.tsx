'use client'
import { useState } from 'react'
import { archiveProducts, moveProducts, setItemsAvailable } from '@/app/(office)/office/catalogue/actions'
import { rp } from '@/lib/money'
import type { CatalogueData, CatalogueItem } from '@/lib/office-data'
import { categoryText } from '@/lib/office-text'
import { toast } from '@/lib/toast'
import { CategoryDialog } from './CategoryDialog'
import { ImportDialog } from './ImportDialog'
import { ItemForm } from './ItemForm'
import { OutletSelect, Switch, Thumb, useAct } from './ui'

const sells = (p: CatalogueItem) => p.kind !== 'display'
const STATUS: [string, string, (p: CatalogueItem) => boolean][] = [
  ['', 'Semua status', (p) => !p.archived], ['on', 'Tersedia', (p) => !p.archived && sells(p) && p.available], ['off', 'Habis', (p) => !p.archived && sells(p) && !p.available],
  ['nophoto', 'Belum ada foto', (p) => !p.archived && !p.image], ['nocost', 'Biaya bahan kosong', (p) => !p.archived && sells(p) && !p.cost], ['arch', 'Diarsipkan', (p) => p.archived],
]

export function Catalogue({ data, outlet, outlets }: { data: CatalogueData; outlet: { id: string; name: string }; outlets: { id: string; name: string }[] }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [status, setStatus] = useState('')
  const [picked, setPicked] = useState<number[]>([]), [open, setOpen] = useState<'new' | 'cats' | 'import' | number | null>(null)
  const { act, busy, error } = useAct()
  const fits = STATUS.find(([k]) => k === status)![2], archive = status === 'arch', hidden = new Set(data.categories.filter((c) => c.hidden).map((c) => c.id))
  const live = data.products.filter((p) => !p.archived && sells(p) && !hidden.has(p.categoryId))
  const order = new Map(data.categories.map((c, i) => [c.id, i])), catName = new Map(data.categories.map((c) => [c.id, categoryText(c)]))
  const list = data.products.filter((p) => fits(p) && p.name.toLowerCase().includes(q.trim().toLowerCase()) && (!cat || p.categoryId === Number(cat)))
    .sort((a, b) => order.get(a.categoryId)! - order.get(b.categoryId)! || a.name.localeCompare(b.name))
  const chosen = list.filter((p) => picked.includes(p.id)), ids = chosen.map((p) => p.id) // only what is on screen, so nobody changes an item they do not see
  const bulk = (run: () => ReturnType<typeof archiveProducts>, say: string) => act(run, () => { setPicked([]); toast(say) })
  const n = `${ids.length} item`, stock = chosen.filter(sells).map((p) => p.id), m = `${stock.length} item`, close = () => setOpen(null) // an item that is only shown is never sold out
  return (
    <>
      <div className="hd">
        <h1>Katalog</h1>
        <OutletSelect outlets={outlets} value={outlet.id} />
        <button className="btn" onClick={() => setOpen('new')}>Tambah item</button>
        <p>{live.length} item di menu, {live.filter((p) => !p.available).length} habis di {outlet.name}. Harga dan stok diatur per outlet, dan langsung berlaku di aplikasi dan web.</p>
      </div>
      <div className="bar">
        <input type="search" placeholder="Cari nama" aria-label="Cari nama" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="short" aria-label="Kategori" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Semua kategori</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{categoryText(c)}</option>)}</select>
        <select className="short" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        <button className="tx" onClick={() => setOpen('cats')}>Kelola kategori</button>
        <button className="tx" onClick={() => setOpen('import')}>Impor menu</button>
      </div>
      <p className="err" role="alert">{error}</p>
      {ids.length > 0 && (
        <div className="bulk">
          <b>{n} dipilih</b>
          {archive ? <button className="tx" disabled={busy} onClick={() => bulk(() => archiveProducts(ids, false), `${n} kembali ke menu`)}>Kembalikan ke menu</button> : <>
            <button className="tx" disabled={busy || !stock.length} onClick={() => bulk(() => setItemsAvailable(outlet.id, stock, true), `${m} tersedia di ${outlet.name}`)}>Tandai tersedia</button>
            <button className="tx" disabled={busy || !stock.length} onClick={() => bulk(() => setItemsAvailable(outlet.id, stock, false), `${m} habis di ${outlet.name}`)}>Tandai habis</button>
            <button className="tx" disabled={busy} onClick={() => bulk(() => archiveProducts(ids, true), `${n} diarsipkan di semua outlet`)}>Arsipkan</button>
            <select className="short" aria-label="Pindah kategori" value="" disabled={busy} onChange={(e) => { const to = Number(e.target.value); bulk(() => moveProducts(ids, to), `${n} pindah ke ${catName.get(to)}`) }}><option value="">Pindah kategori</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{categoryText(c)}</option>)}</select>
          </>}
          <button className="tx" onClick={() => setPicked([])}>Batal pilih</button>
        </div>
      )}
      <table>
        <thead><tr>
          <th className="hide pick0"><label><input type="checkbox" aria-label="Pilih semua" checked={list.length > 0 && ids.length === list.length} onChange={(e) => setPicked(e.target.checked ? list.map((p) => p.id) : [])} /></label></th>
          <th>Item</th><th className="hide">Kategori</th><th className="num">Harga</th><th className="num hide">Harga poin</th><th className="av">{!archive && 'Tersedia'}</th><th><span className="sr">Ubah</span></th>
        </tr></thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id} className={archive || (sells(p) && !p.available) ? 'off' : undefined}>
              <td className="hide pick0"><label><input type="checkbox" aria-label={`Pilih ${p.name}`} checked={picked.includes(p.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, p.id] : picked.filter((x) => x !== p.id))} /></label></td>
              <td><span className="pr"><Thumb src={p.image} /><span>{p.name}{!archive && (!sells(p) ? <><br /><span className="tag">Hanya dipajang</span></> : !p.available && <><br /><span className="tag">Habis</span></>)}</span></span></td>
              <td className="hide">{catName.get(p.categoryId)}</td>
              <td className="num">{sells(p) && p.price !== null && rp(p.price)}</td>
              <td className="num hide">{sells(p) && (p.points ?? <span className="mut">Belum diisi</span>)}</td>
              <td className="av">{!archive && sells(p) && <Switch on={p.available} label={`${p.name} tersedia`} onChange={(on) => act(() => setItemsAvailable(outlet.id, [p.id], on), undefined, true)} />}</td>
              <td className="num">{archive
                ? <button className="tx" aria-label={`Kembalikan ${p.name}`} disabled={busy} onClick={() => bulk(() => archiveProducts([p.id], false), `${p.name} kembali ke menu`)}>Kembalikan</button>
                : <button className="tx" aria-label={`Ubah ${p.name}`} onClick={() => setOpen(p.id)}>Ubah</button>}</td>
            </tr>
          ))}
          {!list.length && <tr><td colSpan={7} className="mut">Tidak ada item yang cocok.</td></tr>}
        </tbody>
      </table>
      {(open === 'new' || typeof open === 'number') && <ItemForm item={data.products.find((p) => p.id === open)} data={data} outlet={outlet} outlets={outlets} onClose={close} />}
      {open === 'cats' && <CategoryDialog categories={data.categories} onClose={close} />}
      {open === 'import' && <ImportDialog data={data} outlet={outlet} onClose={close} />}
    </>
  )
}
