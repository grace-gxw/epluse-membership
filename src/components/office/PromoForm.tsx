'use client'
/* eslint-disable @next/next/no-img-element */
import { useState, type FormEvent } from 'react'
import { savePromo, uploadBanner } from '@/app/(office)/office/promos/actions'
import type { Result } from '@/lib/errors'
import { digits, grouped, listText, PROMO_NAMES, promoClash, promoRule } from '@/lib/office-text'
import type { PromoRow, PromoType } from '@/lib/promos'
import { toast } from '@/lib/toast'
import type { PromoItem } from './Promos'
import { Dialog, NumberInput, PictureInput, upload, useAct, type Picked } from './ui'

const text = (n: number | null | undefined) => (n ? grouped(n) : '')

export function PromoForm({ promo, promos, items, outlets, today, onClose }: { promo?: PromoRow; promos: PromoRow[]; items: PromoItem[]; outlets: { id: string; name: string }[]; today: string; onClose: () => void }) {
  const [f, setF] = useState({
    name: promo?.name ?? '', title: promo?.title ?? '', type: promo?.type ?? ('percent' as PromoType), value: text(promo?.value), buy: text(promo?.buy_qty ?? 2), get: text(promo?.get_qty ?? 1),
    some: !!promo?.product_ids.length, ids: promo?.product_ids ?? [], from: promo?.starts_on ?? today, to: promo?.ends_on ?? '', outlet: promo?.outlet_id ?? '', app: promo?.show_in_app ?? true, web: promo?.show_on_web ?? true, banner: promo?.banner_path ?? null,
  })
  const [q, setQ] = useState(''), [picture, setPicture] = useState<Picked | null>(null)
  const { act, busy, error, setError } = useAct()
  const set = (x: Partial<typeof f>) => { setF((old) => ({ ...old, ...x })); setError('') }
  const member = f.type === 'member_price', bundle = f.type === 'buy_x_get_y', some = f.some || member, ids = some ? f.ids : []
  const value = digits(f.value), draft = { id: promo?.id ?? 0, type: f.type, value, buy_qty: digits(f.buy), get_qty: digits(f.get), product_ids: ids, starts_on: f.from, ends_on: f.to, outlet_id: f.outlet || null }
  const clash = f.from && f.to ? promoClash(draft, promos) : []
  const wrong = !f.name.trim() ? 'Isi nama promo.' : bundle ? (!draft.buy_qty || !draft.get_qty ? 'Isi jumlah beli dan gratis.' : draft.buy_qty > 20 || draft.get_qty > 20 ? 'Jumlah beli dan gratis paling besar 20.' : '')
    : !value ? 'Isi besar potongannya.' : !member && value > 100 ? 'Diskon paling besar 100%.' : !member && /[.,]/.test(f.value) ? 'Isi diskon dengan angka bulat, tanpa koma.' : ''
  const missing = wrong || (some && !ids.length ? 'Pilih minimal satu item.' : !f.from || !f.to ? 'Isi tanggal mulai dan selesai.' : f.from > f.to ? 'Tanggal selesai tidak boleh sebelum tanggal mulai.' : '')

  async function save(): Promise<Result> {
    let banner = f.banner
    if (picture) {
      const r = await upload(picture, uploadBanner)
      if (!r.ok) return r
      banner = r.url
      set({ banner }); setPicture(null) // it is stored now: another try must not send it again
    }
    return savePromo({ id: promo?.id, name: f.name, title: f.title || null, type: f.type, value: bundle ? null : value, buy: bundle ? draft.buy_qty : null, get: bundle ? draft.get_qty : null,
      productIds: ids, outlet: draft.outlet_id, from: f.from, to: f.to, active: promo?.active ?? true, app: f.app, web: f.web, banner })
  }
  const submit = (e: FormEvent) => { e.preventDefault(); if (missing) return setError(missing); act(save, () => { onClose(); toast('Promo tersimpan') }) }

  return (
    <Dialog title={promo ? 'Ubah promo' : 'Buat promo'} onClose={onClose}>
      <form className="fm" onSubmit={submit}>
        <label>Nama promo<input value={f.name} maxLength={80} placeholder="Misalnya: Diskon Imlek 15%" autoComplete="off" onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Tulisan untuk pelanggan <small>boleh dikosongkan kalau sama</small><input value={f.title} maxLength={80} autoComplete="off" onChange={(e) => set({ title: e.target.value })} /></label>
        <label>Jenis<select value={f.type} onChange={(e) => set({ type: e.target.value as PromoType, value: '' })}>{Object.entries(PROMO_NAMES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        {bundle ? <div className="two"><label>Beli<NumberInput value={f.buy} onChange={(buy) => set({ buy })} /></label><label>Gratis<NumberInput value={f.get} onChange={(get) => set({ get })} /></label></div>
          : member ? <label>Potongan per item (Rupiah)<NumberInput value={f.value} onChange={(value) => set({ value })} /></label>
            : <label>Diskon (%)<input inputMode="numeric" autoComplete="off" value={f.value} onChange={(e) => set({ value: e.target.value })} /></label>}
        <fieldset>
          <legend>Berlaku untuk</legend>
          {!member && <div className="two"><label className="ck"><input type="radio" name="scope" checked={!some} onChange={() => set({ some: false })} />Semua menu</label><label className="ck"><input type="radio" name="scope" checked={some} onChange={() => set({ some: true })} />Item tertentu</label></div>}
          {some && <>
            <input type="search" placeholder="Cari nama item" aria-label="Cari nama item" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} style={{ marginBottom: 8 }} />
            <div className="pick">{items.filter((i) => (i.onMenu || f.ids.includes(i.id)) && i.name.toLowerCase().includes(q.trim().toLowerCase())).map((i) => <label key={i.id} className="ck"><input type="checkbox" checked={f.ids.includes(i.id)} onChange={(e) => set({ ids: e.target.checked ? [...f.ids, i.id] : f.ids.filter((x) => x !== i.id) })} />{i.name}</label>)}</div>
          </>}
        </fieldset>
        <div className="two"><label>Mulai<input type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label><label>Selesai<input type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} /></label></div>
        <label>Outlet<select value={f.outlet} onChange={(e) => set({ outlet: e.target.value })}><option value="">Semua outlet</option>{outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <PictureInput label="Gambar banner (16:9)" onPick={setPicture}>{picture || f.banner ? <img className="ban" src={picture?.url ?? f.banner!} alt="Banner promo ini" /> : <span className="ban">Belum ada</span>}</PictureInput>
        <fieldset><legend>Tampilkan banner di</legend><div className="two"><label className="ck"><input type="checkbox" checked={f.app} onChange={(e) => set({ app: e.target.checked })} />Aplikasi</label><label className="ck"><input type="checkbox" checked={f.web} onChange={(e) => set({ web: e.target.checked })} />Web</label></div>{!picture && !f.banner && (f.app || f.web) && <p className="hint">Belum ada gambar, jadi belum ada banner yang tampil. Promonya tetap berlaku.</p>}</fieldset>
        {!wrong && <p className="rule"><b>{promoRule(draft, new Map(items.map((i) => [i.id, i.name])))}</b>{clash.length > 0 && <><br />Waktunya bersamaan dengan {listText(clash.map((p) => p.name))}. Satu pesanan hanya memakai satu promo, yang paling hemat.</>}{!missing && f.to < today && <><br />Tanggal selesainya sudah lewat, jadi promo ini tidak berjalan.</>}</p>}
        <p className="err" role="alert">{error}</p>
        <div className="end"><button className="btn ln" type="button" onClick={onClose}>Batal</button><button className="btn" disabled={busy}>Simpan promo</button></div>
      </form>
    </Dialog>
  )
}
