'use client'
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react'
import { setPromoActive } from '@/app/(office)/office/promos/actions'
import { dayId, shortDayId } from '@/lib/dates'
import { promoRule, promoState } from '@/lib/office-text'
import type { PromoRow } from '@/lib/promos'
import { toast } from '@/lib/toast'
import { PromoForm } from './PromoForm'
import { Switch, useAct } from './ui'

export type PromoItem = { id: number; name: string; onMenu: boolean }

export function Promos({ promos, items, outlets, today }: { promos: PromoRow[]; items: PromoItem[]; outlets: { id: string; name: string }[]; today: string }) {
  const [open, setOpen] = useState<'new' | number | null>(null)
  const { act, error } = useAct()
  const names = new Map(items.map((i) => [i.id, i.name]))
  // What runs now comes first, then what is still to come. A paused one keeps its place: the switch must not move the card away.
  const when = (p: PromoRow) => (today > p.ends_on ? 2 : today < p.starts_on ? 1 : 0), sorted = [...promos].sort((a, b) => when(a) - when(b) || a.starts_on.localeCompare(b.starts_on) || a.id - b.id)
  return (
    <>
      <div className="hd"><h1>Promo</h1><button className="btn" onClick={() => setOpen('new')}>Buat promo</button></div>
      <p className="rule"><b>Satu pesanan memakai satu promo.</b> Kalau pesanan cocok dengan beberapa promo, yang paling hemat dipilih otomatis.</p>
      <p className="err" role="alert">{error}</p>
      {sorted.map((p) => { const t = promoState(p, today); return (
        <article className="promo" key={p.id}>
          {p.banner_path ? <img className="ban" src={p.banner_path} alt="" /> : <span className="ban">Belum ada banner</span>}
          <div>
            <h2>{p.name}</h2>
            <p>{promoRule(p, names)}</p>
            <dl>
              <div><dt>Berlaku</dt><dd>{p.starts_on.slice(0, 4) === p.ends_on.slice(0, 4) ? shortDayId(p.starts_on) : dayId(p.starts_on)} sampai {dayId(p.ends_on)}</dd></div>
              <div><dt>Outlet</dt><dd>{p.outlet_id ? outlets.find((o) => o.id === p.outlet_id)?.name : 'Semua outlet'}</dd></div>
              <div><dt>Banner tampil di</dt><dd>{p.banner_path ? [p.show_in_app && 'Aplikasi', p.show_on_web && 'Web'].filter(Boolean).join(' dan ') || 'Tidak ditampilkan' : 'Belum ada banner'}</dd></div>
            </dl>
          </div>
          <div className="act">
            <span className={`tag ${t.tone}`}>{t.text}</span>
            <Switch on={p.active} label={`Aktifkan ${p.name}`} onChange={(on) => act(() => setPromoActive(p.id, on), () => toast(on ? `${p.name} aktif` : `${p.name} dijeda`), true)} />
            <button className="tx" aria-label={`Ubah ${p.name}`} onClick={() => setOpen(p.id)}>Ubah</button>
          </div>
        </article>
      ) })}
      {!promos.length && <p className="none">Belum ada promo.</p>}
      {open !== null && <PromoForm promo={promos.find((p) => p.id === open)} promos={promos} items={items} outlets={outlets} today={today} onClose={() => setOpen(null)} />}
    </>
  )
}
