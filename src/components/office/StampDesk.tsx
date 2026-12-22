'use client'
/* eslint-disable @next/next/no-img-element */
import { unstable_rethrow } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { confirmRedemption, findMember, redeemFreeDrink, saveReceipt, type Request } from '@/app/(staff)/staff/stamp/actions'
import { STAMP_CUPS } from '@/content/home'
import { dayId, shortDayId } from '@/lib/dates'
import type { DeskRules } from '@/lib/office-data'
import { digits, ledgerText, phoneText } from '@/lib/office-text'
import { toast } from '@/lib/toast'
import { Scanner } from './Scanner'
import { Confirm, Dialog, useAct } from './ui'

type Found = Extract<Awaited<ReturnType<typeof findMember>>, { ok: true }>
type Outlet = { id: string; name: string }

/** The counter for purchases outside the app: find a member, add a receipt, give a free drink, hand out what points bought. */
export function StampDesk({ outlet, rules }: { outlet: Outlet; rules: DeskRules }) {
  const { act, busy, error, setError } = useAct({ not_found: 'Kode tidak ditemukan. Cek lagi, atau pindai QR-nya.' })
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [member, setMember] = useState<Found['member'] | null>(null)
  const [request, setRequest] = useState<Request | null>(null)

  const find = (text: string) => { setScanning(false); setMember(null); act(() => findMember(outlet.id, text), (r) => { setMember(r.member); setRequest(r.request); setCode(r.member.code) }) }
  // What came before this is saved already, so a failure here only leaves the old numbers on screen.
  const again = async (m: Found['member']) => { try { const r = await findMember(outlet.id, m.code); if (r.ok) setMember(r.member) } catch (e) { unstable_rethrow(e) } }

  return (
    <div className="desk">
      <form className="pan fm" onSubmit={(e) => { e.preventDefault(); if (code.trim()) find(code); else setError('Ketik kode member, atau pindai QR-nya.') }}>
        <label>Kode member<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="EE-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
        <p className="err" role="alert">{error}</p>
        <button className="btn" disabled={busy}>Cari member</button>
        <button className="btn ln" type="button" disabled={busy} onClick={() => setScanning(true)}>Pindai kode QR</button>
      </form>
      {member ? <Member key={member.id} m={member} outlet={outlet} rules={rules} reload={() => again(member)} scan={() => setScanning(true)} /> : <p className="none">{busy ? 'Mencari…' : 'Pindai QR di HP member atau ketik kodenya. Stamp, poin, dan riwayatnya muncul di sini.'}</p>}
      {scanning && <Dialog title="Pindai kode QR" onClose={() => setScanning(false)}><Scanner onRead={find} /><div className="end"><button className="btn ln" type="button" onClick={() => setScanning(false)}>Tutup</button></div></Dialog>}
      {member && request && <Redemption m={member} r={request} outlet={outlet} reload={() => again(member)} onClose={() => setRequest(null)} />}
    </div>
  )
}

/** The item a member picked on their phone. Nothing is taken before the cashier confirms. */
function Redemption({ m, r, outlet, reload, onClose }: { m: Found['member']; r: Request; outlet: Outlet; reload: () => Promise<void>; onClose: () => void }) {
  const { act, busy, error } = useAct()
  const no = r.status !== 'requested' ? 'Kode ini sudah dipakai. Minta member membuat kode baru di HP-nya.'
    : r.outlet.id !== outlet.id ? `Kode ini dibuat untuk ${r.outlet.name}, bukan ${outlet.name}.`
      : r.points > m.balance ? `Butuh ${r.points} poin, sedangkan ${m.name} punya ${m.balance}.` : ''
  if (no) return <Dialog title="Tidak bisa ditukar" onClose={onClose}><p>{no}</p><div className="end"><button className="btn" type="button" onClick={onClose}>Tutup</button></div></Dialog>
  return (
    <Confirm title={`Berikan ${r.item} ke ${m.name}?`} yes="Berikan item" busy={busy} error={error} onClose={onClose} onYes={() => act(() => confirmRedemption(r.id), async () => { await reload(); onClose(); toast(`${r.item} ditukar`) })}>
      <p>{r.points} poin dipakai. Saldo {m.name} menjadi {m.balance - r.points} poin.</p>
    </Confirm>
  )
}

function Member({ m, outlet, rules, reload, scan }: { m: Found['member']; outlet: Outlet; rules: DeskRules; reload: () => Promise<void>; scan: () => void }) {
  const { act, busy, error, setError } = useAct()
  const free = useAct()
  const [no, setNo] = useState(''), [paid, setPaid] = useState(''), [drinks, setDrinks] = useState(1)
  const [asking, setAsking] = useState(false)
  const amount = digits(paid), points = Math.floor(amount / rules.earnRate), goal = m.stampGoal, enough = m.stamps >= goal

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!no.trim()) return setError('Isi nomor struk.')
    if (!amount) return setError('Isi jumlah bayar.')
    act(() => saveReceipt({ outlet: outlet.id, memberId: m.id, receiptNo: no, amount, drinks }), async (r) => { await reload(); setNo(''); setPaid(''); setDrinks(1); toast(`Tersimpan: ${r.points} poin dan ${r.stamps} stamp untuk ${m.name}`, 3000) })
  }
  return (
    <section aria-label={m.name}>
      <div className="mem">
        <div><h2>{m.name}</h2><span className="mut">{m.tier}{m.phone && `, ${phoneText(m.phone)}`}</span></div>
        <div><span className="mut sm">Stamp</span><b className="no">{m.stamps} / {goal}</b></div>
        <div><span className="mut sm">Poin</span><b className="no">{m.balance}</b></div>
        {m.nextExpiryAt && <span className="mut sm">{m.nextExpiryPoints} poin kedaluwarsa {dayId(m.nextExpiryAt)}</span>}
      </div>
      {goal === STAMP_CUPS.length && <div className="cups" role="img" aria-label={`${Math.min(goal, m.stamps)} dari ${goal} stamp`}>{STAMP_CUPS.map((c, i) => <img key={i} src={i < m.stamps ? c.on : c.src} alt="" width={c.w} />)}</div>}
      <form className="pan fm" onSubmit={save}>
        <h2>Tambah dari struk</h2>
        <div className="two">
          <label>Nomor struk<input value={no} maxLength={40} autoComplete="off" autoCapitalize="characters" onChange={(e) => setNo(e.target.value)} /></label>
          <label>Jumlah bayar<input value={paid} inputMode="numeric" placeholder="84.000" autoComplete="off" onChange={(e) => setPaid(e.target.value)} /></label>
        </div>
        <div><span id="dr-l"><b>Jumlah minuman</b></span><div className="step" role="group" aria-labelledby="dr-l"><button type="button" aria-label="Kurangi" onClick={() => setDrinks(Math.max(0, drinks - 1))}>−</button><output aria-live="polite">{drinks}</output><button type="button" aria-label="Tambah" onClick={() => setDrinks(Math.min(rules.maxDrinks, drinks + 1))}>+</button></div></div>
        <p className="prev">{m.name} mendapat {points} poin dan {drinks} stamp</p>
        <p className="err" role="alert">{error}</p>
        <button className="btn" disabled={busy}>Simpan struk</button>
      </form>
      <div className="pair">
        <div className="pan"><h2>Tukar minuman gratis</h2><p className="mut">{enough ? `Stamp cukup. ${goal} stamp dipakai, sisanya terbawa ke kartu berikutnya.` : `Kurang ${goal - m.stamps} stamp lagi.`}</p><button className="btn ln" type="button" disabled={!enough || free.busy} onClick={() => { free.setError(''); setAsking(true) }}>Tukar {goal} stamp</button></div>
        <div className="pan"><h2>Tukar poin</h2><p className="mut">Member memilih item di HP-nya, lalu menunjukkan kode QR penukaran.</p><button className="btn ln" type="button" onClick={scan}>Pindai kode tukar</button></div>
      </div>
      <h2 className="hist">Riwayat</h2>
      {m.history.length ? <table><tbody>{m.history.map((h, i) => { const t = ledgerText(h); return <tr key={i}><td className="mut nw">{shortDayId(h.at)}</td><td>{t.what}{h.outlet && <span className="mut sm"> {h.outlet}</span>}</td><td className="num">{t.change}</td></tr> })}</tbody></table> : <p className="none">Belum ada riwayat.</p>}
      {asking && (
        <Confirm title={`Tukar ${goal} stamp?`} yes="Tukar sekarang" busy={free.busy} error={free.error} onClose={() => setAsking(false)} onYes={() => free.act(() => redeemFreeDrink(m.id, outlet.id), async () => { await reload(); setAsking(false); toast('Minuman gratis ditukar') })}>
          <p>{m.name} mendapat satu minuman gratis di {outlet.name}.</p>
        </Confirm>
      )}
    </section>
  )
}
