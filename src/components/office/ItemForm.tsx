'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { archiveProducts, saveProduct, setCost, setPrice, uploadPhoto } from '@/app/(office)/office/catalogue/actions'
import type { Result } from '@/lib/errors'
import type { CatalogueData, CatalogueItem } from '@/lib/office-data'
import { categoryText, digits, grouped } from '@/lib/office-text'
import { checkOptionsText, optionsText } from '@/lib/options'
import { pointsPrice } from '@/lib/pricing'
import { toast } from '@/lib/toast'
import { Dialog, NumberInput, PictureInput, Thumb, upload, useAct, type Picked } from './ui'

const money = (n: number | null | undefined) => (n ? grouped(n) : '')

/** A new item (no `item`), or one that exists. The price and cost are those of this outlet, unless "every outlet" is ticked. */
export function ItemForm({ item, data, outlet, outlets, onClose }: { item?: CatalogueItem; data: CatalogueData; outlet: { id: string; name: string }; outlets: { id: string }[]; onClose: () => void }) {
  const d = item ? item.drinkProfile : { temps: 'both' as const, sugar: true, ice: true, milk: true }
  const [f, setF] = useState({
    name: item?.name ?? '', category: item?.categoryId ?? data.categories[0]?.id ?? 0, kind: item?.kind ?? 'drink', price: money(item?.price), cost: money(item?.cost), all: false, description: item?.description ?? '',
    temps: d?.temps ?? '', sugar: d?.sugar ?? false, ice: d?.ice ?? false, milk: d?.milk ?? false, options: optionsText(item?.options ?? []), pair: item?.pairId ?? 0,
  })
  const [photo, setPhoto] = useState<Picked | null>(null)
  const [id, setId] = useState(item?.id) // a new item has one as soon as it is saved, also when the picture after it fails
  const { act, busy, error, setError } = useAct()
  const set = (x: Partial<typeof f>) => { setF((old) => ({ ...old, ...x })); setError('') }
  const price = digits(f.price), cost = digits(f.cost), points = pointsPrice(cost, data.divisor), sells = f.kind !== 'display'
  const hidden = sells && data.categories.find((c) => c.id === f.category)?.hidden

  async function save(options: CatalogueItem['options']): Promise<Result> {
    const r = await saveProduct({
      id, name: f.name, categoryId: f.category, kind: f.kind, price: sells ? price : undefined, description: f.description, options, pairId: f.pair || null,
      sku: item?.sku ?? '', prepMinutes: item?.prepMinutes ?? null, photoChecked: item?.photoChecked ?? false,
      drinkProfile: f.kind === 'drink' && f.temps ? { temps: f.temps, sugar: f.sugar, ice: f.ice, milk: f.milk } : null,
    })
    if (!r.ok) return r
    setId(r.id)
    if (sells) {
      const where = !item || f.all ? outlets.map((o) => o.id) : [outlet.id]
      if (id && (f.all || price !== item?.price)) { const p = await setPrice(where, [r.id], price); if (!p.ok) return p }
      if (f.all || cost !== (item?.cost ?? 0)) { const c = await setCost(where, [r.id], cost); if (!c.ok) return c }
    }
    return photo ? upload(photo, (form) => uploadPhoto(r.id, form)) : r
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const own = checkOptionsText(f.options, item?.options ?? [])
    if (!f.name.trim()) return setError('Isi nama item.')
    if (sells && !price) return setError('Isi harga jual.')
    if (sells && cost > price) return setError('Biaya bahan lebih besar dari harga jual. Periksa lagi.')
    if ('line' in own) return setError(`Pilihan tambahan, baris ${own.line}: tulis seperti contoh, dan jangan memakai nama yang sama dua kali.`)
    const here = item && sells && !f.all && price !== item.price // the other outlets keep theirs
    act(() => save(own.groups), () => { onClose(); toast(hidden || !sells ? 'Tersimpan, tetapi tidak tampil di menu' : here ? `Tersimpan. Harga baru ini hanya untuk ${outlet.name}` : item ? 'Tersimpan, dan langsung tampil di aplikasi' : `${f.name.trim()} masuk ke menu`, 3000) })
  }

  return (
    <Dialog title={item ? 'Ubah item' : 'Tambah item'} onClose={onClose}>
      <form className="fm" onSubmit={submit}>
        <PictureInput label={item?.image || photo ? 'Ganti foto' : 'Foto'} onPick={setPhoto}>{photo ? <img className="th" src={photo.url} alt="Foto baru" /> : <Thumb src={item?.image ?? null} />}</PictureInput>
        <label>Nama<input value={f.name} maxLength={80} autoComplete="off" onChange={(e) => set({ name: e.target.value })} /></label>
        <div className="two">
          <label>Kategori<select value={f.category} onChange={(e) => set({ category: Number(e.target.value) })}>{data.categories.map((c) => <option key={c.id} value={c.id}>{categoryText(c)}</option>)}</select></label>
          <label>Jenis<select value={f.kind} onChange={(e) => set({ kind: e.target.value as typeof f.kind })}><option value="drink">Minuman</option><option value="food">Makanan</option><option value="display">Hanya dipajang</option></select></label>
        </div>
        {hidden && <p className="rule">Kategori ini disembunyikan, jadi pelanggan belum melihat item ini. Nyalakan kategorinya lewat Kelola kategori.</p>}
        {sells ? <>
          <div className="two"><label>Harga jual<NumberInput value={f.price} onChange={(price) => set({ price })} /></label><label>Biaya bahan<NumberInput value={f.cost} onChange={(cost) => set({ cost })} /></label></div>
          <p className="rule">{points ? `Bisa ditukar dengan ${points} poin.` : 'Tanpa biaya bahan, item ini tidak bisa ditukar dengan poin.'}</p>
          {item ? <label className="ck"><input type="checkbox" checked={f.all} onChange={(e) => set({ all: e.target.checked })} />Pakai harga dan biaya bahan ini di semua outlet, bukan hanya {outlet.name}</label> : <p className="hint">Item baru langsung ada di semua outlet dengan harga ini.</p>}
        </> : <p className="hint">Tidak masuk daftar menu dan tidak bisa dipesan. Hanya kue dan pastry pilihan yang tampil di halaman depan aplikasi.</p>}
        <label>Deskripsi di aplikasi<textarea rows={3} maxLength={500} value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
        {f.kind === 'drink' && (
          <fieldset>
            <legend>Pilihan untuk pelanggan</legend>
            <label><span className="sr">Suhu</span><select value={f.temps} onChange={(e) => set({ temps: e.target.value as typeof f.temps })}><option value="both">Panas atau dingin</option><option value="hot">Selalu panas</option><option value="iced">Selalu dingin</option><option value="">Tanpa pilihan</option></select></label>
            {f.temps && <div className="two">{([['sugar', 'Kadar gula'], ['ice', 'Jumlah es'], ['milk', 'Susu oat']] as const).map(([k, t]) => <label key={k} className="ck"><input type="checkbox" disabled={k === 'ice' && f.temps === 'hot'} checked={f[k] && !(k === 'ice' && f.temps === 'hot')} onChange={(e) => set({ [k]: e.target.checked })} />{t}</label>)}</div>}
          </fieldset>
        )}
        <details>
          <summary>Pilihan tambahan dan saran</summary>
          <div className="fm">
            <label>Pilihan tambahan <small>satu baris untuk satu pilihan</small><textarea rows={3} placeholder={'Saus*: Sambal, Keju +5.000'} value={f.options} onChange={(e) => set({ options: e.target.value })} /></label>
            <p className="hint">Tanda * artinya wajib dipilih. Angka setelah + adalah tambahan harga.</p>
            <label>Disarankan bersama<select value={f.pair} onChange={(e) => set({ pair: Number(e.target.value) })}><option value={0}>Otomatis</option>{data.products.filter((p) => p.id !== item?.id && ((!p.archived && p.kind !== 'display') || p.id === f.pair)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          </div>
        </details>
        {item && <Link className="tx flush" href={`/office/catalogue/${item.id}?outlet=${outlet.id}`}>Riwayat harga dan penjualan</Link>}
        <p className="err" role="alert">{error}</p>
        <div className="end">
          {item && <button className="tx" type="button" style={{ marginRight: 'auto' }} disabled={busy} onClick={() => act(() => archiveProducts([item.id], true), () => { onClose(); toast(`${item.name} diarsipkan di semua outlet`) })}>Arsipkan</button>}
          <button className="btn ln" type="button" onClick={onClose}>Batal</button><button className="btn" disabled={busy}>{item ? 'Simpan' : 'Tambah item'}</button>
        </div>
      </form>
    </Dialog>
  )
}
