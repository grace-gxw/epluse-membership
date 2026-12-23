'use client'
import { useState } from 'react'
import { ItemSheet, Qty } from '@/components/menu/ItemSheet'
import { useAddToBag, type MenuCtx } from '@/components/menu/useAddToBag'
import { Sheet } from '@/components/site/Sheet'
import { Photo } from '@/components/site/ui'
import { optionParts } from '@/lib/checkout'
import { priceOf, type MenuItem } from '@/lib/menu'
import { rp } from '@/lib/money'
import type { BagLine } from '@/lib/pricing'
import { toast } from '@/lib/toast'
import { Notices } from './Notices'
import type { useBagData } from './useBagData'

/** What the bag costs: an offer, items paid with points, and the total. */
export function PromoRow({ promo }: { promo: { name: string; discount: number } | null }) {
  return promo && <div className="cut"><span>{promo.name}</span><span>−{rp(promo.discount)}</span></div>
}

/** The bag as a panel: change a line, take it out, or add what goes well with it. */
export function BagSheet({ d, onClose, foot }: { d: ReturnType<typeof useBagData>; onClose: () => void; foot: React.ReactNode }) {
  const { bag, dispatch, ctx } = d
  const here: MenuCtx = { outlet: bag.outlet ?? '', member: ctx?.member ?? null, pts: ctx?.pts ?? {} }
  const add = useAddToBag(here)
  const [panel, setPanel] = useState<{ m: MenuItem; edit?: BagLine } | null>(null)
  const more = (l: BagLine, delta: 1 | -1) => {
    if (l.free && delta > 0 && add.left < (ctx?.pts[l.productId] ?? 0)) { toast('Not enough points for one more'); return }
    dispatch({ type: 'qty', key: l.key, delta })
  }
  const inBag = new Set(bag.lines.map((l) => l.productId))
  const ideas = [...new Set(bag.lines.flatMap((l) => ctx?.pairs[l.productId] ?? []))].filter((id) => !inBag.has(id)).map((id) => d.items.get(id)).filter((m) => !!m?.available).slice(0, 2) as MenuItem[]

  return (
    <Sheet title={ctx ? `Your bag, ${ctx.outlet.name}` : 'Your bag'} onClose={onClose}
      foot={<div className="stack"><div className="sums"><PromoRow promo={d.totals.promo} />{d.totals.pointsUsed > 0 && <div><span>Free items</span><span>{d.totals.pointsUsed} points</span></div>}<div className="t no"><span>Total</span><span className="ttl">{rp(d.totals.total)}</span></div></div>{foot}</div>}>
      <Notices notes={d.notes} />
      {d.failed && <p className="note bad" role="alert">{d.failed}</p>}
      <ul>
        {bag.lines.map((l) => {
          const m = d.items.get(l.productId), unit = d.unit(l.key, l.seenUnitPrice), name = m?.name ?? 'Item', wrong = d.problem(l)
          return (
            <li className={'ln1' + (wrong ? ' off' : '')} key={l.key}>
              <Photo src={m?.img} />
              <span><b>{name}</b><small>{optionParts(l).join(', ')}</small>{wrong && <small className="bad">{wrong}</small>}</span>
              <span className="r">{l.free && <span className="tag">{(ctx?.pts[l.productId] ?? 0) * l.qty} points</span>}{l.free && unit > 0 && <br />}{(!l.free || unit > 0) && rp(unit * l.qty)}</span>
              <span className="ctl">
                <span>{!l.free && m && <button type="button" className="txt" aria-label={`Change ${name}`} onClick={() => setPanel({ m, edit: l })}>Change</button>}<button type="button" className="txt" aria-label={`Remove ${name}`} onClick={() => dispatch({ type: 'remove', key: l.key })}>Remove</button></span>
                <Qty value={l.qty} min={0} onChange={(x) => more(l, x)} />
              </span>
            </li>
          )
        })}
      </ul>
      {ideas.length > 0 && <>
        <h3 className="sec">Goes well with your bag</h3>
        <ul>{ideas.map((m) => <li className="ln1" key={m.id}><Photo src={m.img} /><span><b>{m.name}</b><small>{rp(priceOf(m, [], false, add.isMember))}</small></span><button type="button" className="btn ln sl" aria-label={`Add ${m.name}`} onClick={() => { if (m.groups.length) setPanel({ m }); else add.quickAll([m]) }}>Add</button></li>)}</ul>
      </>}
      {panel && <ItemSheet key={panel.edit?.key ?? panel.m.id} m={panel.m} ctx={here} edit={panel.edit} onClose={() => setPanel(null)} />}
    </Sheet>
  )
}
