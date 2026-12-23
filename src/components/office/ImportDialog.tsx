'use client'
import { useState } from 'react'
import { importProducts } from '@/app/(office)/office/catalogue/actions'
import { parseImport, type ImportError, type ImportRow } from '@/lib/import'
import { rp } from '@/lib/money'
import type { CatalogueData } from '@/lib/office-data'
import { toast } from '@/lib/toast'
import { Dialog, useAct } from './ui'

const WHY: Record<ImportError['why'], string> = { parts: 'isinya lebih dari tiga bagian', name: 'kategori atau nama kosong', long: 'nama terlalu panjang', price: 'harga tidak terbaca', twice: 'nama ini sudah ada di atas' }
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Many items at once, one per line. Below the field stands what every line will do. */
export function ImportDialog({ data, outlet, onClose }: { data: CatalogueData; outlet: { name: string }; onClose: () => void }) {
  const [text, setText] = useState('')
  const { act, busy, error } = useAct()
  const { rows, errors } = parseImport(text), lines = text.split(/\r?\n/)
  const found = (r: ImportRow) => data.products.find((p) => same(p.name, r.name))
  const good = rows.filter((r) => found(r)?.kind !== 'display') // an item that is only shown has no price to change
  return (
    <Dialog title="Impor menu" onClose={onClose}>
      <label>Satu item per baris: kategori; nama; harga<textarea rows={6} value={text} placeholder={'Coffee; Latte; 42.000\nSnack; French Fries; 38'} onChange={(e) => setText(e.target.value)} /></label>
      <p className="hint">Bisa juga disalin langsung dari Excel. Harga di bawah 1.000 dibaca sebagai ribuan. Harga berlaku di semua outlet.</p>
      {rows.length + errors.length > 0 && (
        <div className="slist fit"><table><tbody>
          {errors.map((e) => <tr key={`e${e.line}`}><td>{lines[e.line - 1]}</td><td colSpan={2}><span className="tag bad wrap">Baris {e.line} dilewati: {WHY[e.why]}</span></td></tr>)}
          {rows.map((r, i) => {
            const old = found(r), cat = data.categories.find((c) => same(c.name, r.category)), moves = old && cat && old.categoryId !== cat.id
            return (
              <tr key={i}>
                <td>{r.name}{!cat ? <><br /><span className="mut sm">Kategori baru: {r.category}</span></> : moves && <><br /><span className="mut sm">Pindah ke {cat.name}</span></>}</td>
                <td>{!old ? <span className="tag ok">Baru</span> : old.kind === 'display' ? <span className="tag bad">Dilewati, hanya dipajang</span> : old.archived ? <span className="tag due">Kembali ke menu</span> : old.price !== r.price ? <span className="tag due">Harga berubah</span> : <span className="tag">Harga sama</span>}</td>
                <td className="num">{old && old.kind !== 'display' && old.price !== null && old.price !== r.price && <><s className="mut">{rp(old.price)}</s><br /></>}{old?.kind !== 'display' && rp(r.price)}</td>
              </tr>
            )
          })}
        </tbody></table></div>
      )}
      {good.some(found) && <p className="hint">Harga lama yang tertulis di sini adalah harga di {outlet.name}.</p>}
      <p className="err" role="alert">{error}</p>
      <div className="end">
        <button className="btn ln" type="button" onClick={onClose}>Batal</button>
        <button className="btn" type="button" disabled={!good.length || busy} onClick={() => act(() => importProducts(good.map((r) => `${r.category};${r.name};${r.price}`).join('\n')), (r) => { onClose(); toast(`${r.created} item baru, ${r.updated} diperbarui`, 3000) })}>{good.length ? `Impor ${good.length} item` : 'Impor'}</button>
      </div>
    </Dialog>
  )
}
