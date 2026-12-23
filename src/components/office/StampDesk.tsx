'use client'
/* eslint-disable @next/next/no-img-element */
import { unstable_rethrow } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { confirmRedemption, findMember, redeemFreeDrink, saveReceipt } from '@/app/(staff)/staff/stamp/actions'
import { STAMP_CUPS } from '@/content/brand'
import { dayId, shortDayId } from '@/lib/dates'
import { rp } from '@/lib/money'
import type { DeskRequest, DeskRules } from '@/lib/office-data'
import { digits, ledgerText, phoneText } from '@/lib/office-text'
import { toast } from '@/lib/toast'
import { Scanner } from './Scanner'
import { Confirm, Dialog, NumberInput, Thumb, useAct } from './ui'

type Desk = Extract<Awaited<ReturnType<typeof findMember>>, { ok: true }>['member']
type Found = { member: Desk; request: DeskRequest | null }
type Outlet = { id: string; name: string }

/** The counter for purchases outside the app: find a member, add a receipt, give a free drink, hand out what points bought. */
export function StampDesk({ outlet, rules }: { outlet: Outlet; rules: DeskRules }) {
  const { act, busy, error, setError } = useAct({ not_found: 'Member tidak ditemukan. Periksa kode atau nomor HP-nya, atau pindai QR-nya.' })
  const input = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [found, setFound] = useState<Found | null>(null)
  const [give, setGive] = useState<{ r: DeskRequest | null } | null>(null) // the question whether to hand an item out; null inside: the scanned code is no longer valid

  const find = (text: string) => { setScanning(false); setFound(null); act(() => findMember(outlet.id, text), (r) => { setFound(r); setCode(r.member.code); if (r.asked) setGive({ r: r.request }) }) }
  // What came before this is saved already, so a failure here only leaves the old numbers on screen.
  const again = async (m: Desk) => { try { const r = await findMember(outlet.id, m.code); if (r.ok) setFound(r) } catch (e) { unstable_rethrow(e) } }
  const type = () => { flushSync(() => setScanning(false)); input.current?.focus() } // the window first gives the focus back to its button

  return (
    <div className="desk">
      <form className="pan fm" onSubmit={(e) => { e.preventDefault(); if (code.trim()) find(code); else { setError('Ketik kode atau nomor HP member, atau pindai QR-nya.'); input.current?.focus() } }}>
        <label>Kode member atau nomor HP<input ref={input} value={code} onChange={(e) => setCode(e.target.value)} onFocus={(e) => e.target.select()} placeholder="EE-XXXX-XXXX" maxLength={200} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
        <p className="err" role="alert">{error}</p>
        <button className="btn" disabled={busy}>Cari member</button>
        <button className="btn ln" type="button" disabled={busy} onClick={() => setScanning(true)}>Pindai kode QR</button>
      </form>
      {found ? <Member key={found.member.id} m={found.member} request={found.request} outlet={outlet} rules={rules} reload={() => again(found.member)} scan={() => setScanning(true)} give={(r) => setGive({ r })} />
        : <p className="none">{busy ? 'Mencari…' : 'Pindai QR di HP member, atau ketik kode atau nomor HP-nya. Stamp, poin, dan riwayatnya muncul di sini.'}</p>}
      {scanning && <Dialog title="Pindai kode QR" onClose={() => setScanning(false)}><Scanner onRead={find} /><div className="end"><button className="btn ln" type="button" onClick={type}>Ketik kode</button><button className="btn ln" type="button" onClick={() => setScanning(false)}>Tutup</button></div></Dialog>}
      {found && give && <Redemption m={found.member} r={give.r} outlet={outlet} reload={() => again(found.member)} onClose={() => setGive(null)} />}
    </div>
  )
}

/** Why this item cannot be handed out here. Empty: it can. The database checks all of it again. */
function refusal(m: Desk, r: DeskRequest | null, outlet: Outlet): string {
  if (!r || r.expired) return 'Kode tukar ini tidak berlaku lagi. Minta member membuat kode baru di HP-nya.'
  if (r.status !== 'requested') return 'Kode ini sudah dipakai. Minta member membuat kode baru di HP-nya.'
  if (r.outlet.id !== outlet.id) return `Kode ini dibuat untuk ${r.outlet.name}, bukan ${outlet.name}.`
  if (r.soldOut) return `${r.item} sedang habis di ${outlet.name}. Minta member memilih item lain.`
  return r.points > m.balance ? `Butuh ${r.points} poin, sedangkan ${m.name} punya ${m.balance}.` : ''
}

/** The item a member picked on their phone. Nothing is taken before the cashier confirms. */
function Redemption({ m, r, outlet, reload, onClose }: { m: Desk; r: DeskRequest | null; outlet: Outlet; reload: () => Promise<void>; onClose: () => void }) {
  const { act, busy, error } = useAct()
  const no = refusal(m, r, outlet)
  if (!r || no) return <Dialog title="Tidak bisa ditukar" onClose={onClose}><p>{no}</p><div className="end"><button className="btn" type="button" onClick={onClose}>Tutup</button></div></Dialog>
  return (
    <Confirm title={`Berikan ${r.item} ke ${m.name}?`} yes="Berikan item" busy={busy} error={error} onClose={onClose} onYes={() => act(() => confirmRedemption(r.id), async () => { await reload(); onClose(); toast(`${r.item} ditukar`, 3000) })}>
      <div className="pr"><Thumb src={r.image} /><span>{r.item}{r.price !== null && <><br /><span className="mut sm">Biasanya {rp(r.price)}</span></>}</span></div>
      <p>{r.points} poin dipakai. Saldo {m.name} menjadi {m.balance - r.points} poin.</p>
    </Confirm>
  )
}

function Member({ m, request, outlet, rules, reload, scan, give }: { m: Desk; request: DeskRequest | null; outlet: Outlet; rules: DeskRules; reload: () => Promise<void>; scan: () => void; give: (r: DeskRequest) => void }) {
  const { act, busy, error, setError } = useAct()
  const free = useAct()
  const [no, setNo] = useState(''), [paid, setPaid] = useState(''), [drinks, setDrinks] = useState(1)
  const [asking, setAsking] = useState(false)
  const amount = digits(paid), points = Math.floor(amount / rules.earnRate), goal = m.stampGoal, enough = m.stamps >= goal
  const waiting = request?.status === 'requested' && !request.expired ? request : null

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
          <label>Jumlah bayar<NumberInput value={paid} placeholder="84.000" onChange={setPaid} /></label>
        </div>
        <div><span id="dr-l"><b>Jumlah minuman</b></span><div className="step" role="group" aria-labelledby="dr-l"><button type="button" aria-label="Kurangi" onClick={() => setDrinks(Math.max(0, drinks - 1))}>−</button><output aria-live="polite">{drinks}</output><button type="button" aria-label="Tambah" onClick={() => setDrinks(Math.min(rules.maxDrinks, drinks + 1))}>+</button></div>{drinks >= rules.maxDrinks && <p className="hint">Paling banyak {rules.maxDrinks} stamp per struk.</p>}</div>
        <p className="prev">{m.name} mendapat {points} poin dan {drinks} stamp</p>
        <p className="err" role="alert">{error}</p>
        <button className="btn" disabled={busy}>Simpan struk</button>
      </form>
      <div className="pair">
        <div className="pan"><h2>Tukar minuman gratis</h2><p className="mut">{enough ? `Stamp cukup. ${goal} stamp dipakai, sisanya terbawa ke kartu berikutnya.` : `Kurang ${goal - m.stamps} stamp lagi.`}</p><button className="btn ln" type="button" disabled={!enough || free.busy} onClick={() => { free.setError(''); setAsking(true) }}>Tukar {goal} stamp</button></div>
        <div className="pan"><h2>Tukar poin</h2>{waiting ? <><p className="mut">{m.name} memilih {waiting.item} untuk {waiting.points} poin.</p><button className="btn ln" type="button" onClick={() => give(waiting)}>Berikan item</button></> : <><p className="mut">Member memilih item di HP-nya, lalu menunjukkan kode QR penukaran.</p><button className="btn ln" type="button" onClick={scan}>Pindai kode tukar</button></>}</div>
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
