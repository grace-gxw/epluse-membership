'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { placeOrder } from '@/app/(site)/checkout/actions'
import { joinHref, storesHref } from '@/components/site/nav'
import { Sheet } from '@/components/site/Sheet'
import { Icon, Photo, Top } from '@/components/site/ui'
import { keyAfter, keyFor, optionParts, outcomeOf, pickupError, restoreKey, slotLabel, type PlaceResult } from '@/lib/checkout'
import { errorMessage } from '@/lib/errors'
import { rp } from '@/lib/money'
import { isPickupPhone } from '@/lib/phone'
import { pickupSlots } from '@/lib/slots'
import { closedText, waitMinutes } from '@/lib/store-view'
import { BagSheet, PromoRow } from './BagSheet'
import { Notices } from './Notices'
import { PointsSheet } from './PointsSheet'
import { useBagData } from './useBagData'

type Payment = 'counter' | 'gateway'
type Service = 'take_away' | 'dine_in'
const SERVICES: [Service, string, 'seat' | 'bag'][] = [['dine_in', 'Dine in', 'seat'], ['take_away', 'Take away', 'bag']]
const METHODS: [Payment, string, string][] = [
  ['gateway', 'QRIS, e-wallet, bank transfer', 'Pay now through Midtrans'],
  ['counter', 'Pay at pickup', 'Pay at the counter when you collect'],
]

// Slots depend on the clock, which differs between the server and the browser, so they are only worked out in the browser.
const tick = (cb: () => void) => { const t = setInterval(cb, 30_000); return () => clearInterval(t) }
const minute = () => Math.floor(Date.now() / 60_000)

/** Checkout on one page. `profile` is the member's own details; null for a guest, who signs in to place the order. */
export function CheckoutForm({ fileMode, profile }: { fileMode: boolean; profile: { name: string; phone: string } | null }) {
  const router = useRouter()
  const d = useBagData()
  const { bag, dispatch, ctx, clearChanges } = d
  const [name, setName] = useState(profile?.name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [who, setWho] = useState(false)
  const [slot, setSlot] = useState('asap')
  const [pay, setPay] = useState<Payment>('gateway')
  const [service, setService] = useState<Service>('take_away')
  const [sheet, setSheet] = useState<'bag' | 'time' | 'points' | null>(null)
  const [err, setErr] = useState('')
  /** The bag may have changed in the panel, so what was wrong with it before no longer counts. */
  const closeSheet = () => { setSheet(null); setErr('') }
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

  const date = new Date(now * 60_000)
  const sl = ctx && now ? pickupSlots(date, ctx.hours) : null
  const chosen = sl && (slot === 'asap' ? sl.asap : sl.slots.includes(slot)) ? slot : 'asap'
  const invalid = profile ? pickupError(name, phone) : null
  const closed = ctx && sl && !sl.asap ? closedText(ctx.hours, date) : null
  const { total, promo, subtotal, fee, pointsEarned, pointsUsed } = d.totals
  const blocked = fileMode || pending || leaving || d.stuck || !!closed

  async function submit() {
    if (blocked || !bag.outlet || !lines) return
    if (invalid) { setWho(true); setErr(invalid); return }
    setErr('')
    setPending(true)
    const k = (key.current = keyFor(key.current))
    const sent = sig
    let r: PlaceResult
    try {
      r = await placeOrder({ outlet: bag.outlet, service, lines: bag.lines, pickupName: name.trim(), pickupPhone: phone, pickupAt: chosen === 'asap' ? null : chosen, payment: pay, idempotencyKey: k,
        seenTotal: total, seenPoints: pointsUsed })
    } catch {
      // No answer: the order may exist, so the next try keeps the key and gets that order back.
      key.current = restoreKey(k, sent, sigNow.current)
      setErr(errorMessage(''))
      setPending(false)
      return
    }
    key.current = keyAfter(k, 'responded')
    const o = outcomeOf(r, pay)
    if (o.kind === 'redirect' || o.kind === 'done') {
      setLeaving(true)
      dispatch({ type: 'clear' })
      clearChanges()
      if (o.kind === 'done') { router.push('/orders/' + o.ref); return }
      // The order exists now. Back from the payment page leads to the order, not to a second checkout.
      window.history.replaceState(null, '', '/orders/' + o.ref)
      window.location.assign(o.url)
      return
    }
    if (o.kind === 'login') { router.push(joinHref('/checkout')); return }
    if (o.kind === 'changed') { d.refuse(o.notices); setErr(errorMessage('changed')) }
    else { d.refuse([]); setErr(o.message) } // asks again what is on sale: a choice may be gone
    setPending(false)
  }

  const top = <Top title="Your order" back={bag.outlet ? `/menu/${bag.outlet}` : '/menu'} />
  if (!d.hydrated || leaving) return top
  if (!lines) return <>{top}<div className="pad"><Notices notes={d.notes} /><div className="empty"><p className="ttl">Your bag is empty</p><p className="mut">Your usual is one tap away.</p><Link className="btn" href="/menu">See the menu</Link></div></div></>
  if (!ctx) return <>{top}<div className="pad">{d.failed && <p className="note bad" role="alert">{d.failed}</p>}</div></>

  const wait = `about ${waitMinutes(ctx.hours.leadMinutes, ctx.queue)} minutes`
  const problem = fileMode ? errorMessage('ordering_unavailable') : closed ? `${closed}.` : d.stuck ? 'Change what is not available first.' : err
  return (
    <>
      {top}
      <div className="pad">
        <Notices notes={d.notes} />
        {d.failed && <p className="note bad" role="alert">{d.failed}</p>}
        <Link className="link" href={storesHref({ next: '/checkout' })}><span><Icon n="pin" /><span><b>{ctx.outlet.name}</b><small>{ctx.outlet.sub}</small></span></span><Icon n="next" /></Link>
        <button type="button" className="link" aria-haspopup="dialog" disabled={!!closed} onClick={() => setSheet('time')}><span><Icon n="clock" /><span><b>Pickup time</b><small>{closed ?? (chosen === 'asap' ? `As soon as possible, ${wait}` : `Today at ${slotLabel(chosen)}`)}</small></span></span><Icon n="next" /></button>
        {profile && <>
          <button type="button" className="link" aria-expanded={who} onClick={() => setWho(!who)}><span><Icon n="me" /><span><b>{name.trim() || 'Pickup name'}</b><small>{phone || 'Phone number'}</small></span></span><span className="tag">{who ? 'Done' : 'Change'}</span></button>
          {who && (
            <div className="who">
              <label>Name for pickup<input className="inp" value={name} maxLength={60} autoComplete="name" aria-invalid={!name.trim() || undefined} onChange={(e) => setName(e.target.value)} /></label>
              <label>Phone number<input className="inp" type="tel" inputMode="tel" autoComplete="tel" value={phone} aria-invalid={!isPickupPhone(phone) || undefined} onChange={(e) => setPhone(e.target.value)} /></label>
            </div>
          )}
        </>}
        <div className="two" role="radiogroup" aria-label="How you will have it">
          {SERVICES.map(([v, label, icon]) => <label key={v} className="opt mid"><input type="radio" name="service" checked={service === v} onChange={() => setService(v)} /><Icon n={icon} />{label}</label>)}
        </div>

        <div className="sec row sp"><h2>Order summary</h2><button type="button" className="txt" aria-haspopup="dialog" onClick={() => setSheet('bag')}>Change</button></div>
        <ul>
          {bag.lines.map((l) => {
            const m = d.items.get(l.productId), unit = d.unit(l.key, l.seenUnitPrice), wrong = d.problem(l)
            return (
              <li className={'ln1' + (wrong ? ' off' : '')} key={l.key}>
                <Photo src={m?.img} />
                <span><b>{m?.name ?? 'Item'}</b><small>{optionParts(l).join(', ')}</small>{wrong && <small className="bad">{wrong}</small>}</span>
                <span className="r">{l.free && <span className="tag">{(ctx.pts[l.productId] ?? 0) * l.qty} points</span>}{l.free && unit > 0 && <br />}{(!l.free || unit > 0) && rp(unit * l.qty)}<small>x {l.qty}</small></span>
              </li>
            )
          })}
        </ul>
        {ctx.member ? ctx.rewards.length > 0 && <button type="button" className="link" aria-haspopup="dialog" onClick={() => setSheet('points')}><span><Icon n="gift" />Use points for a free item</span><span className="tag">{ctx.member.balance - pointsUsed} points <Icon n="next" /></span></button>
          : !fileMode && <Link className="link" href={joinHref('/checkout')}><span><Icon n="gift" />{pointsEarned ? `Log in to earn ${pointsEarned} ${pointsEarned === 1 ? 'point' : 'points'}` : 'Log in to collect points'}</span><Icon n="next" /></Link>}

        {total > 0 && <>
          <h2 className="sec">Payment method</h2>
          <div className="stack" role="radiogroup" aria-label="Payment method">
            {METHODS.map(([v, title, text]) => <label key={v} className="opt"><input type="radio" name="pay" checked={pay === v} onChange={() => setPay(v)} /><span className="grow"><b>{title}</b><small>{text}</small></span><Icon n="check" className="ck" /></label>)}
          </div>
        </>}

        <h2 className="sec">Payment details</h2>
        <div className="sums">
          <div><span>Subtotal</span><span>{rp(subtotal)}</span></div>
          <PromoRow promo={promo} />
          {pointsUsed > 0 && <div><span>Free items</span><span>{pointsUsed} points</span></div>}
          <div><span>Service fee</span><span>{fee ? rp(fee) : 'None'}</span></div>
          <div className="t"><span>Total</span><span className="ttl">{rp(total)}</span></div>
        </div>
        {promo && <p className="mut sm">One offer per order: the one that saves you the most.</p>}
        {ctx.member && pointsEarned > 0 && <p className="mut sm r">Earns {pointsEarned} {pointsEarned === 1 ? 'point' : 'points'} when you collect</p>}
      </div>
      <div className="pay">
        <div role="alert">{problem && <p className={fileMode ? '' : 'bad'}>{problem}</p>}</div>
        {profile || fileMode ? <button type="button" className="btn" disabled={blocked} aria-busy={pending} onClick={submit}>{pending ? 'One moment' : pay === 'gateway' && total ? `Pay ${rp(total)}` : 'Place order'}</button>
          : <Link className="btn" href={joinHref('/checkout')}>Log in to order</Link>}
      </div>
      {sheet === 'bag' && <BagSheet d={d} onClose={closeSheet} foot={<button type="button" className="btn" onClick={closeSheet}>Done</button>} />}
      {sheet === 'points' && <PointsSheet d={d} onClose={closeSheet} />}
      {sheet === 'time' && sl && (
        <Sheet title="Pickup time" onClose={closeSheet} foot={<button type="button" className="btn" onClick={closeSheet}>Done</button>}>
          <div className="stack" role="radiogroup" aria-label="Pickup time">
            {['asap', ...sl.slots].map((v) => <label key={v} className="opt"><input type="radio" name="slot" checked={chosen === v} onChange={() => setSlot(v)} /><span className="grow">{v === 'asap' ? 'As soon as possible' : `Today at ${slotLabel(v)}`}{v === 'asap' && <small>{wait[0].toUpperCase() + wait.slice(1)}</small>}</span><Icon n="check" className="ck" /></label>)}
          </div>
        </Sheet>
      )}
    </>
  )
}
