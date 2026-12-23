'use client'
import { useState, type FormEvent } from 'react'
import { createStaff, setStaffActive, setStaffPassword, updateStaff } from '@/app/(office)/office/settings/actions'
import { toast } from '@/lib/toast'
import { Dialog, Switch, useAct } from './ui'

type Account = { id: string; name: string; email: string | null; role: 'admin' | 'staff'; active: boolean; outlets: string[] }
type Outlets = { id: string; name: string }[]

export function Team({ team, outlets, me }: { team: Account[]; outlets: Outlets; me: string }) {
  const [open, setOpen] = useState<'new' | string | null>(null)
  const { act, error } = useAct()
  return (
    <>
      <div className="intro">
        <p className="mut">Akun hanya dibuat dari sini. Staf hanya membuka Pesanan dan Meja stamp di outletnya, dan bisa menandai item habis di sana. Manajemen membuka semua halaman di bagian ini.</p>
        <button className="btn" onClick={() => setOpen('new')}>Tambah akun</button>
      </div>
      <p className="err" role="alert">{error}</p>
      <div className="scroll"><table>
        <thead><tr><th>Nama</th><th className="hide">Email</th><th>Peran</th><th>Outlet</th><th>Aktif</th><th><span className="sr">Ubah</span></th></tr></thead>
        <tbody>{team.map((t) => (
          <tr key={t.id} className={t.active ? undefined : 'off'}>
            <td className="name">{t.name}{t.id === me && <span className="mut"> (Anda)</span>}</td><td className="hide">{t.email}</td><td>{t.role === 'admin' ? 'Manajemen' : 'Staf'}</td>
            <td>{t.role === 'admin' ? 'Semua' : t.outlets.map((o) => outlets.find((x) => x.id === o)?.name.replace('E+E ', '')).join(', ')}</td>
            <td><Switch on={t.active} label={`Akun ${t.name} aktif`} disabled={t.id === me} onChange={(on) => act(() => setStaffActive(t.id, on), () => toast(on ? `Akun ${t.name} aktif` : `${t.name} tidak bisa masuk lagi`), true)} /></td>
            <td className="num"><button className="tx" aria-label={`Ubah ${t.name}`} onClick={() => setOpen(t.id)}>Ubah</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      {open && <AccountForm account={team.find((t) => t.id === open)} outlets={outlets} own={open === me} onClose={() => setOpen(null)} />}
    </>
  )
}

function AccountForm({ account, outlets, own, onClose }: { account?: Account; outlets: Outlets; own: boolean; onClose: () => void }) {
  const [f, setF] = useState({ name: account?.name ?? '', email: '', password: '', role: account?.role ?? ('staff' as Account['role']), outlets: account?.outlets ?? [] })
  const { act, busy, error, setError } = useAct()
  const set = (x: Partial<typeof f>) => { setF((old) => ({ ...old, ...x })); setError('') }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!f.name.trim()) return setError('Isi nama.')
    if (!account && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Isi email yang benar.')
    if ((!account || f.password) && (f.password.length < 12 || f.password.length > 72)) return setError('Kata sandi harus 12 sampai 72 karakter.')
    if (f.role === 'staff' && !f.outlets.length) return setError('Pilih minimal satu outlet.')
    const { name, role } = f, where = role === 'staff' ? f.outlets : []
    act(async () => {
      if (!account) return createStaff({ name, role, outlets: where, email: f.email.trim(), password: f.password })
      const r = await updateStaff(account.id, { name, role, outlets: where })
      return r.ok && f.password ? setStaffPassword(account.id, f.password) : r
    }, () => { onClose(); toast(!account ? `Akun ${name.trim()} dibuat` : f.password ? `Kata sandi ${name.trim()} sudah diganti` : 'Akun tersimpan', 3000) })
  }
  return (
    <Dialog title={account ? 'Ubah akun' : 'Tambah akun'} onClose={onClose}>
      <form className="fm" autoComplete="off" onSubmit={submit}>
        <label>Nama<input value={f.name} maxLength={60} autoComplete="off" onChange={(e) => set({ name: e.target.value })} /></label>
        {account ? <p className="mut">Masuk dengan email {account.email}</p> : <label>Email<input type="email" value={f.email} maxLength={200} autoComplete="off" onChange={(e) => set({ email: e.target.value })} /></label>}
        <div>
          <label>{account ? 'Kata sandi baru' : 'Kata sandi'} <small>minimal 12 karakter, berikan langsung ke orangnya</small><input type="text" value={f.password} maxLength={72} autoComplete="new-password" autoCapitalize="none" spellCheck={false} onChange={(e) => set({ password: e.target.value })} /></label>
          {account && <p className="hint">Kosongkan kalau tidak diganti. Yang lama tidak bisa dilihat. Setelah diganti, {own ? 'Anda' : 'akun ini'} keluar dari semua perangkat dan masuk lagi dengan kata sandi baru.</p>}
        </div>
        <label>Peran<select value={f.role} disabled={own} onChange={(e) => set({ role: e.target.value as Account['role'] })}><option value="staff">Staf outlet</option><option value="admin">Manajemen</option></select></label>
        {f.role === 'staff' && <fieldset><legend>Outlet</legend><div className="two">{outlets.map((o) => <label key={o.id} className="ck"><input type="checkbox" checked={f.outlets.includes(o.id)} onChange={(e) => set({ outlets: e.target.checked ? [...f.outlets, o.id] : f.outlets.filter((x) => x !== o.id) })} />{o.name}</label>)}</div></fieldset>}
        <p className="err" role="alert">{error}</p>
        <div className="end"><button className="btn ln" type="button" onClick={onClose}>Batal</button><button className="btn" disabled={busy}>{account ? 'Simpan' : 'Tambah akun'}</button></div>
      </form>
    </Dialog>
  )
}
