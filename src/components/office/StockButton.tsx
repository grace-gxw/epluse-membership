'use client'
import { useOptimistic, useState } from 'react'
import { setAvailability } from '@/app/(staff)/staff/orders/actions'
import type { Stock } from '@/lib/office-data'
import { Dialog, Switch, Thumb, useAct } from './ui'

/** "Mark as sold out" for outlet staff: names and a switch, no prices. */
export function StockButton({ outlet, stock }: { outlet: { id: string; name: string }; stock: Stock[] }) {
  const [order, setOrder] = useState<number[] | null>(null) // fixed while the window is open, so nothing jumps away under a finger
  const [q, setQ] = useState('')
  const { act, error, setError } = useAct()
  const [now, flip] = useOptimistic(stock, (all, s: { id: number; on: boolean }) => all.map((x) => (x.id === s.id ? { ...x, available: s.on } : x))) // a switch that waits for the server gets pressed twice
  const open = () => { setQ(''); setError(''); setOrder([...stock].sort((a, b) => Number(a.available) - Number(b.available)).map((s) => s.id)) }
  const list = (order ?? []).flatMap((id) => now.find((s) => s.id === id) ?? []).filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <button className="btn ln" onClick={open}>Tandai habis</button>
      {order && (
        <Dialog title="Tandai habis" onClose={() => setOrder(null)}>
          <p className="mut">Matikan item yang habis di {outlet.name}. Pelanggan tidak bisa memesannya sampai dinyalakan lagi.</p>
          <input type="search" placeholder="Cari nama item" aria-label="Cari nama item" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="slist">
            {list.map((s) => (
              <li key={s.id} className="srow"><Thumb src={s.image} /><span className={s.available ? '' : 'mut'}>{s.name}{!s.available && <><br /><span className="tag">Habis</span></>}</span><Switch on={s.available} label={`${s.name} tersedia`} onChange={(on) => act(() => { flip({ id: s.id, on }); return setAvailability(outlet.id, [s.id], on) }, undefined, true)} /></li>
            ))}
            {!list.length && <li className="none">Tidak ada item dengan nama itu.</li>}
          </ul>
          <p className="err" role="alert">{error}</p>
          <div className="end"><button className="btn" type="button" onClick={() => setOrder(null)}>Selesai</button></div>
        </Dialog>
      )}
    </>
  )
}
