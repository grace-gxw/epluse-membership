'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { DrinkPanel } from '@/components/menu/DrinkPanel'
import { useAddToBag } from '@/components/menu/useAddToBag'
import { optionParts } from '@/lib/checkout'
import { placeholderImage } from '@/lib/home-data'
import { committedPoints, priceOf, type MenuItem } from '@/lib/menu'
import { rp } from '@/lib/money'
import type { BagLine } from '@/lib/pricing'
import { toast } from '@/lib/toast'
import { Notices } from './Notices'
import { useBagData } from './useBagData'

const img = (m: MenuItem) => m.img ?? placeholderImage(m.name)

function Chips({ l }: { l: BagLine }) {
  const parts = optionParts(l)
  return parts.length ? <div className="o-ot cz-ot">{parts.map((p, i) => <span key={i}>{p}</span>)}</div> : null
}

/** A drink with choices from the suggestions opens its panel (add), or from Edit its panel (edit). Anything else is one tap. */
type Panel = { m: MenuItem; edit?: BagLine }

export function BagView() {
  const router = useRouter()
  const d = useBagData()
  const { bag, dispatch, ctx } = d
  const [panel, setPanel] = useState<Panel | null>(null)
  const add = useAddToBag({ outlet: bag.outlet ?? '', member: ctx?.member ?? null, pts: ctx?.pts ?? {} })

  const n = bag.lines.reduce((a, l) => a + l.qty, 0)
  const lines = bag.lines.length
  // Until the bag is read from storage and the item details arrive there is nothing true to show below the title.
  const ready = d.hydrated && (!lines || !!ctx)

  const more = (l: BagLine, delta: number) => {
    if (l.free && delta > 0 && ctx?.member && committedPoints(bag.lines, ctx.pts) + (ctx.pts[l.productId] ?? 0) > ctx.member.balance) { toast('Not enough points for one more'); return }
    dispatch({ type: 'qty', key: l.key, delta })
  }
  const edit = (l: BagLine) => {
    const m = d.items.get(l.productId)
    if (!m) return
    if (m.panel) setPanel({ m, edit: l })
    else router.push(`/menu/${bag.outlet}/${m.id}?edit=${encodeURIComponent(l.key)}`)
  }

  const inBag = new Set(bag.lines.map((l) => l.productId))
  const sug = [...new Set(bag.lines.flatMap((l) => ctx?.pairs[l.productId] ?? []))].filter((id) => !inBag.has(id) && d.items.has(id)).slice(0, 3)
  const used = ctx ? committedPoints(bag.lines, ctx.pts) : 0
  const member = ctx?.member ?? null

  return (
    <div className="wrap pgx o-bag">
      <div className="lb">{ctx && lines ? 'Pickup at ' + ctx.outlet.name : 'Your bag'}</div>
      <h1 className="sf">{lines ? <>Your bag<i>, {n} in.</i></> : 'Your bag'}</h1>
      {ready && <Notices notes={d.notes} />}
      {d.failed && <div className="err" role="alert">{d.failed}</div>}
      {ready && lines > 0 && ctx && (
        <div className="ml" style={{ gridTemplateColumns: '1fr 380px' }}>
          <div>
            {bag.lines.map((l) => {
              const m = d.items.get(l.productId)
              if (!m) return null
              const u = d.unit(l.key, l.seenUnitPrice)
              return (
                <div className={`rw o-rw ${l.free ? 'p-free' : ''}`} key={l.key}>
                  <img src={img(m)} alt={m.name} />
                  <div>
                    <h3>{m.name}</h3>
                    <div className="mut">
                      {l.free ? <><em className="p-fr">Redeemed · {ctx.pts[l.productId] || '–'} pts each</em>{u ? ' + ' + rp(u) + ' options' : ''}</> : rp(u) + ' each'}
                      {m.available ? '' : <> · <b className="o-so">sold out</b></>}
                    </div>
                    <Chips l={l} />
                    <div className="o-la">
                      {!l.free && <a href="#" onClick={(e) => { e.preventDefault(); edit(l) }}>Edit</a>}
                      <a href="#" onClick={(e) => { e.preventDefault(); dispatch({ type: 'remove', key: l.key }) }}>Remove</a>
                    </div>
                  </div>
                  <div className="o-rr">
                    <div className="q">
                      <button aria-label="One less" onClick={() => more(l, -1)}>−</button>{l.qty}<button aria-label="One more" onClick={() => more(l, 1)}>+</button>
                    </div>
                    <b>{l.free && !u ? 'Free' : rp(u * l.qty)}</b>
                  </div>
                </div>
              )
            })}
            <Link className="e-l" href={`/menu/${bag.outlet}`} style={{ display: 'inline-block', marginTop: 24 }}>Add something else</Link>
            {sug.length > 0 && (
              <div className="c-ups"><div className="lb">Goes well with your bag</div>
                {sug.map((id) => {
                  const m = d.items.get(id)!
                  return (
                    <div className="c-ui" key={id}>
                      <img src={img(m)} alt="" />
                      <span>{m.name}<small>{rp(priceOf(m, [], false, !!member))}</small></span>
                      <button className="cp" onClick={() => { if (m.panel) { if (m.available) setPanel({ m }); else toast('Sold out today') } else add.quick(m) }}>Add</button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
          <div className="o-side">
            {member && (
              <div className="l-dc p-box"><div className="lb">Your points · {member.balance} pts</div>
                <p className="mut">{used ? <>Using <b>{used} pts</b> on free items in this bag. {member.balance - used} pts left after this order.</> : 'Points get you whole items, never money off. Look for "Redeem" on any item in the menu.'}</p></div>
            )}
            <div className="l-sum">
              <div><span>Subtotal</span><span>{rp(d.totals.subtotal)}</span></div>
              {d.totals.promo && <div><span>{d.totals.promo.name}</span><span>−{rp(d.totals.promo.discount)}</span></div>}
              {used > 0 && <div><span>Redeemed with points</span><span>{used} pts</span></div>}
              <div><span>Service fee</span><span>{d.totals.fee ? rp(d.totals.fee) : 'None'}</span></div>
            </div>
            <div className="lb" style={{ marginTop: 14 }}>Total</div>
            <div className="sf" style={{ fontSize: '42.1px', margin: '8px 0' }}>{rp(d.totals.total)}</div>
            <div className="mut">{member ? `Earns ${d.totals.pointsEarned} pts once you collect it. 1 pt for every ${rp(ctx.earnRate)} paid.` : 'Get in first, then this order earns points.'}</div>
            <div className="err"></div>
            <button className="btn" style={{ width: '100%', marginTop: 12 }} disabled={d.soldOut} onClick={() => router.push('/checkout')}>
              {d.soldOut ? 'Remove sold-out items first' : 'Checkout'} <span className="ar">→</span>
            </button>
          </div>
        </div>
      )}
      {d.hydrated && !lines && (
        <>
          <p className="e-p" style={{ marginBottom: 28 }}>Nothing in here yet. Your usual is one tap away.</p>
          <button className="btn al" onClick={() => router.push('/#outlets')}>Pick an outlet</button>
        </>
      )}
      {panel && <DrinkPanel key={panel.edit?.key ?? panel.m.id} m={panel.m} ctx={{ outlet: bag.outlet ?? '', member: ctx?.member ?? null, pts: ctx?.pts ?? {} }} edit={panel.edit} onClosed={() => setPanel(null)} />}
    </div>
  )
}
