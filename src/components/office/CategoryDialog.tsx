'use client'
import { useState } from 'react'
import { addCategory, deleteCategory, hideCategory, moveCategory, renameCategory } from '@/app/(office)/office/catalogue/actions'
import type { CatalogueData } from '@/lib/office-data'
import { officeError } from '@/lib/office-text'
import { toast } from '@/lib/toast'
import { Dialog, Switch, useAct } from './ui'

/** Every change is saved at once; a name when its field is left. That can be by pressing "Selesai", so a refused name is also said outside this window. */
export function CategoryDialog({ categories, onClose }: { categories: CatalogueData['categories']; onClose: () => void }) {
  const [name, setName] = useState('')
  const { act, busy, error, setError } = useAct()
  return (
    <Dialog title="Kelola kategori" onClose={onClose}>
      <p className="mut">Urutan di sini sama dengan urutan di aplikasi. Kategori yang dimatikan tidak tampil di menu pelanggan. Kategori yang masih berisi, juga kalau isinya sudah diarsipkan, tidak bisa dihapus.</p>
      <div>
        {categories.map((c, i) => (
          <div className="crow" key={c.id}>
            <input key={c.name} defaultValue={c.name} maxLength={60} aria-label={`Nama kategori ${c.name}`} autoComplete="off" onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
              onBlur={(e) => { const el = e.currentTarget, to = el.value.trim(); if (!to) { el.value = c.name; return setError('Nama kategori tidak boleh kosong.') } if (to !== c.name) act(async () => { const r = await renameCategory(c.id, to); if (!r.ok) { el.value = c.name; toast(officeError(r.error), 4000) } return r }, () => toast('Nama kategori tersimpan')) }} />
            <span className="mut sm">{c.items} item</span>
            <Switch on={!c.hidden} label={`${c.name} tampil di menu`} onChange={(on) => act(() => hideCategory(c.id, !on), () => toast(on ? `${c.name} tampil di menu` : `${c.name} disembunyikan dari menu`), true)} />
            <button className="tx" type="button" disabled={!i || busy} aria-label={`Naikkan ${c.name}`} onClick={() => act(() => moveCategory(c.id))}>Naik</button>
            <button className="tx" type="button" disabled={c.items > 0 || busy} aria-label={`Hapus ${c.name}`} onClick={() => act(() => deleteCategory(c.id), () => toast(`${c.name} dihapus`))}>Hapus</button>
          </div>
        ))}
      </div>
      <form className="addrow" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return setError('Isi nama kategori baru.'); act(() => addCategory(name), () => { setName(''); toast('Kategori ditambahkan') }) }}>
        <input value={name} maxLength={60} placeholder="Kategori baru" aria-label="Kategori baru" autoComplete="off" onChange={(e) => setName(e.target.value)} /><button className="btn ln" disabled={busy}>Tambah</button>
      </form>
      <p className="err" role="alert">{error}</p>
      <div className="end"><button className="btn" type="button" onClick={onClose}>Selesai</button></div>
    </Dialog>
  )
}
