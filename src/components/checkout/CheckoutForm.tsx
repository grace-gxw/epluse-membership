'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { placeOrder } from '@/app/(site)/checkout/actions'
import { keyAfter, keyFor, restoreKey, optionParts, outcomeOf, pickupError, type PlaceResult } from '@/lib/checkout'
import { isPickupPhone } from '@/lib/phone'
import { errorMessage } from '@/lib/errors'
import { placeholderImage } from '@/lib/home-data'
import { rp } from '@/lib/money'
import { pickupSlots } from '@/lib/slots'
import { Notices } from './Notices'
import { SlotPicker } from './SlotPicker'
import { useBagData } from './useBagData'

type Payment = 'counter' | 'gateway'
type Service = 'take_away' | 'dine_in'
const SERVICES: [Service, string][] = [['take_away', 'Take away'], ['dine_in', 'Dine in']]
const METHODS: { id: Payment; n: string; d: string }[] = [
  { id: 'counter', n: 'Pay at pickup', d: 'Pay at the E+E counter when you collect. Cash or whatever the outlet accepts.' },
  { id: 'gateway', n: 'QRIS, e-wallet, bank transfer', d: 'Pay now through Midtrans. You finish the payment on the next screen.' },
]

// Slots depend on the clock, which differs between the server and the browser, so they are only worked out in the browser.
const tick = (cb: () => void) => { const t = setInterval(cb, 30_000); return () => clearInterval(t) }
const minute = () => Math.floor(Date.now() / 60_000)

/** Checkout: pickup details, slot, the order, how to pay, and Place order. `profile` is the member's own details; null for a guest. */
export function CheckoutForm({ fileMode, profile }: { fileMode: boolean; profile: { name: string; phone: string; code: string } | null }) {
  const router = useRouter()
  const d = useBagData()
  const { bag, dispatch, ctx } = d
  const [name, setName] = useState(profile?.name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [touched, setTouched] = useState(false)
  const [slot, setSlot] = useState('asap')
  const [pay, setPay] = useState<Payment>('counter')
  const [service, setService] = useState<Service>('take_away')
  const [err, setErr] = useState('')
  const [pending, setPending] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const key = useRef<string | null>(null)
  const sigNow = useRef('')
  const now = useSyncExternalStore(tick, minute, () => 0)

  const lines = bag.lines.length
  // The idempotency key belongs to one bag: any change to it ends the key.
  const sig = JSON.stringify(bag.lines)
  useEffect(() => { sigNow.current = sig; key.current = keyAfter(key.current, 'bag-changed') }, [sig])
  // The browser can bring this page back from its cache. After a payment redirect the address is already the order's: load that instead.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (!e.persisted) return; if (location.pathname === '/checkout') setPending(false); else location.reload() }
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])
  // An empty bag has nothing to check out. Not while leaving: placing the order empties it on purpose.
  useEffect(() => { if (d.hydrated && !lines && !leaving) router.replace('/bag') }, [d.hydrated, lines, leaving, router])

  const ready = d.hydrated && lines > 0 && !!ctx
  const sl = ctx && now ? pickupSlots(new Date(now * 60_000), ctx.hours) : null
  const chosen = sl && (slot === 'asap' ? sl.asap : sl.slots.includes(slot)) ? slot : 'asap'
  const invalid = pickupError(name, phone)
  const hours = ctx?.hours
  const show = (t: string | null) => t?.slice(0, 5)
  const closed = !!sl && !sl.asap
  const blocked = fileMode || pending || leaving || d.soldOut || closed

  async function submit() {
    if (blocked || !bag.outlet || !lines) return
    if (invalid) { setTouched(true); return }
    setErr('')
    setPending(true)
    const k = (key.current = keyFor(key.current))
    const sent = sig
    let r: PlaceResult
    try {
      r = await placeOrder({ outlet: bag.outlet, service, lines: bag.lines, pickupName: name.trim(), pickupPhone: phone, pickupAt: chosen === 'asap' ? null : chosen, payment: pay, idempotencyKey: k,
        seenTotal: d.totals.total, seenPoints: d.totals.pointsUsed })
    } catch {
      // No answer: the order may exist, so the next try keeps the key and gets that order back.
      key.current = restoreKey(k, sent, sigNow.current)
      setErr(errorMessage(''))
      setPending(false)
      return
    }
    key.current = keyAfter(k, 'responded')
    const o = outcomeOf(r, pay)
    if (o.kind === 'redirect') {
      // The order exists now. The bag has done its work, and Back from the payment page leads to the order, not to a second checkout.
      setLeaving(true)
      dispatch({ type: 'clear' })
      window.history.replaceState(null, '', '/orders/' + o.ref)
      window.location.assign(o.url)
      return
    }
    if (o.kind === 'done') { setLeaving(true); dispatch({ type: 'clear' }); router.push('/orders/' + o.ref); return }
    if (o.kind === 'login') { router.push(`/join?next=${encodeURIComponent('/checkout')}`); return }
    if (o.kind === 'changed') { d.refuse(o.notices); setErr(errorMessage('changed')) }
    else setErr(o.message)
    setPending(false)
  }

  const shownErr = fileMode ? errorMessage('ordering_unavailable') : err || (touched && invalid) || ''
  const counter = pay === 'counter'

  return (
    <div className="wrap pgx o-co">
      <Link href="/bag" className="lb">← Back to the bag</Link>
      <h1 className="sf" style={{ marginTop: 20 }}>Almost <i>yours.</i></h1>
      {ready && ctx && (
        <div className="o-cg">
          <div>
            <Notices notes={d.notes} />
            <section className="o-st"><span className="o-n">01</span><div><h3>You</h3>
              <p className="mut">{profile ? `Ordering as ${profile.name} · ${profile.code}. Points from this order go to this pass.` : 'Get in first, then this order earns points.'}</p>
              <div className="o-f2">
                <label><span className="lb">Name for pickup</span><input className="inp" value={name} maxLength={60} autoComplete="name" aria-invalid={touched && !name.trim() ? true : undefined} aria-describedby="co-err" onChange={(e) => setName(e.target.value)} onBlur={() => setTouched(true)} /></label>
                <label><span className="lb">Phone</span><input className="inp" value={phone} aria-invalid={touched && !isPickupPhone(phone) ? true : undefined} aria-describedby="co-err" type="tel" inputMode="tel" autoComplete="tel" onChange={(e) => setPhone(e.target.value)} onBlur={() => setTouched(true)} /></label>
              </div></div></section>
            <section className="o-st"><span className="o-n">02</span><div><h3>Pickup at {ctx.outlet.name}</h3>
              <p className="mut">{ctx.outlet.sub}. Collect at the counter and show your order reference.{hours?.openTime && hours.closeTime ? ` Open ${show(hours.openTime)} to ${show(hours.closeTime)}.` : ' Opening hours are set by the outlet team.'}</p>
              <div className="o-slots">
                {SERVICES.map(([v, l]) => (
                  <label key={v} className={service === v ? 'on' : ''}><input type="radio" name="sv" checked={service === v} onChange={() => setService(v)} />{l}</label>
                ))}
              </div>
              {sl && <SlotPicker asap={sl.asap} slots={sl.slots} value={chosen} onChange={setSlot} />}
            </div></section>
            <section className="o-st"><span className="o-n">03</span><div><h3>Your order</h3>
              {bag.lines.map((l) => {
                const m = d.items.get(l.productId)
                if (!m) return null
                const o = optionParts(l).join(' · ')
                return (
                  <div className="o-li" key={l.key}>
                    <span className="o-th"><img src={m.img ?? placeholderImage(m.name)} alt="" /></span>
                    <span>{l.qty} × {m.name}{o && <small>{o}</small>}</span>
                    <b>{rp(d.unit(l.key, l.seenUnitPrice) * l.qty)}</b>
                  </div>
                )
              })}
              <Link className="e-l" href="/bag">Edit the bag</Link></div></section>
            <section className="o-st"><span className="o-n">04</span><div><h3>How you&apos;ll pay</h3>
              <div className="o-pm">
                {METHODS.map((m) => (
                  <label key={m.id} className={pay === m.id ? 'on ' : ' '}>
                    <input type="radio" name="pm" checked={pay === m.id} onChange={() => setPay(m.id)} />
                    <span><b>{m.n}</b><small>{m.d}</small></span>
                  </label>
                ))}
              </div>
              <p className="mut o-fine">{counter ? 'Pay at pickup, or pay now with QRIS, an e-wallet or bank transfer.' : 'Your order is made once the payment is confirmed. The payment page opens after you place the order.'}</p></div></section>
          </div>
          <aside className="o-side o-sum"><div className="lb">Summary</div>
            <div className="l-sum">
              <div><span>Subtotal</span><span>{rp(d.totals.subtotal)}</span></div>
              {d.totals.promo && <div><span>{d.totals.promo.name}</span><span>−{rp(d.totals.promo.discount)}</span></div>}
              {d.totals.pointsUsed > 0 && <div><span>Redeemed with points</span><span>{d.totals.pointsUsed} pts</span></div>}
              <div><span>Service fee</span><span>{d.totals.fee ? rp(d.totals.fee) : 'None'}</span></div>
            </div>
            <div className="lb" style={{ marginTop: 14 }}>To pay{counter ? ' at pickup' : ''}</div>
            <div className="sf" style={{ fontSize: '42.1px', margin: '8px 0' }}>{rp(d.totals.total)}</div>
            <p className="mut">Earns {d.totals.pointsEarned} pts when you collect.</p>
            <div className="err" id="co-err" role="alert">{shownErr}</div>
            <button className="btn" id="pob" style={{ width: '100%', marginTop: 12 }} disabled={blocked} aria-busy={pending} onClick={submit}>Place order <span className="ar">→</span></button>
            <p className="mut o-fine">{counter ? 'You pay at the counter. The outlet confirms your order first.' : 'Paid online. The outlet starts your order once the payment is confirmed.'}</p>
          </aside>
        </div>
      )}
    </div>
  )
}
