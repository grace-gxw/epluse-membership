'use client'
import { useState, type FormEvent } from 'react'
import { saveHours } from '@/app/(office)/office/settings/actions'
import type { Result } from '@/lib/errors'
import { toast } from '@/lib/toast'
import { useAct } from './ui'

type Row = { id: string; name: string; openTime: string | null; closeTime: string | null; slotMinutes: number; leadMinutes: number }
const minutes = (usual: number[], now: number) => [...new Set([...usual, now])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m} menit</option>)

export function Hours({ outlets }: { outlets: Row[] }) {
  const [rows, setRows] = useState(outlets)
  const { act, busy, error, setError } = useAct()
  const set = (id: string, x: Partial<Row>) => { setRows((old) => old.map((r) => (r.id === id ? { ...r, ...x } : r))); setError('') }
  const changed = rows.filter((r) => { const o = outlets.find((x) => x.id === r.id)!; return r.openTime !== o.openTime || r.closeTime !== o.closeTime || r.slotMinutes !== o.slotMinutes || r.leadMinutes !== o.leadMinutes })
  async function save(): Promise<Result> {
    for (const { id, openTime, closeTime, slotMinutes, leadMinutes } of changed) { const r = await saveHours(id, { openTime, closeTime, slotMinutes, leadMinutes }); if (!r.ok) return r }
    return { ok: true }
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const half = rows.find((r) => !r.openTime !== !r.closeTime), turned = rows.find((r) => r.openTime && r.closeTime && r.openTime >= r.closeTime)
    if (half) return setError(`${half.name}: isi jam buka dan jam tutup, atau kosongkan keduanya.`)
    if (turned) return setError(`${turned.name}: jam tutup harus setelah jam buka di hari yang sama. Kalau tutup tengah malam, isi 23.59.`)
    act(save, () => toast('Jam buka tersimpan'))
  }
  return (
    <form onSubmit={submit}>
      <p className="mut lead">Pelanggan hanya bisa memesan dan memilih jam ambil di dalam jam buka. Kalau buka dan tutup dikosongkan, outlet dianggap selalu buka.</p>
      <div className="scroll"><table className="stack">
        <thead><tr><th>Outlet</th><th>Buka</th><th>Tutup</th><th>Jarak jam ambil</th><th>Waktu siap</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}>
            <td className="nw name">{r.name}</td>
            <td data-label="Buka"><input type="time" aria-label={`Buka ${r.name}`} value={r.openTime ?? ''} onChange={(e) => set(r.id, { openTime: e.target.value || null })} /></td>
            <td data-label="Tutup"><input type="time" aria-label={`Tutup ${r.name}`} value={r.closeTime ?? ''} onChange={(e) => set(r.id, { closeTime: e.target.value || null })} /></td>
            <td data-label="Jarak jam ambil"><select aria-label={`Jarak jam ambil ${r.name}`} value={r.slotMinutes} onChange={(e) => set(r.id, { slotMinutes: Number(e.target.value) })}>{minutes([10, 15, 30], r.slotMinutes)}</select></td>
            <td data-label="Waktu siap"><select aria-label={`Waktu siap ${r.name}`} value={r.leadMinutes} onChange={(e) => set(r.id, { leadMinutes: Number(e.target.value) })}>{minutes([10, 15, 20, 30], r.leadMinutes)}</select></td>
          </tr>
        ))}</tbody>
      </table></div>
      <p className="err" role="alert">{error}</p>
      <button className="btn more" disabled={busy || !changed.length}>Simpan jam buka</button>
    </form>
  )
}
