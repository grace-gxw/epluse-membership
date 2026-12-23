'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { pairsFor } from '@/app/(site)/menu/actions'
import { joinHref } from '@/components/site/nav'
import { Sheet } from '@/components/site/Sheet'
import { Dots, Icon, Photo } from '@/components/site/ui'
import { PAIR_IDS } from '@/content/home'
import { buildLine, choicesOf, MAX_NOTE, MAX_QTY, memberOff, priceOf, selectionOf, type MenuItem, type Selection } from '@/lib/menu'
import { rp } from '@/lib/money'
import type { BagLine } from '@/lib/pricing'
import { toast } from '@/lib/toast'
import { Price } from './Price'
import { useAddToBag, type MenuCtx } from './useAddToBag'

export function Qty({ value, onChange, max = MAX_QTY, min = 1 }: { value: number; onChange: (delta: 1 | -1) => void; max?: number; min?: number }) {
  return (
    <span className="qty" role="group" aria-label="Quantity">
      <button type="button" aria-label="One less" disabled={value <= min} onClick={() => onChange(-1)}><Icon n="minus" /></button><b aria-live="polite">{value}</b>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(1)}><Icon n="plus" /></button>
    </span>
  )
}

/**
 * The one panel for every item: photo, choices, note, quantity, and points.
 * `menu`: the items of this store, for "Goes well with it". `edit`: a line of the bag that is changed instead. `free`: this one is paid with points.
 */
export function ItemSheet({ m, ctx, menu, edit, free, onClose, onDone }: { m: MenuItem; ctx: MenuCtx; menu?: Map<number, MenuItem>; edit?: BagLine; free?: boolean; onClose: () => void; onDone?: () => void }) {
  const bag = useAddToBag(ctx)
  const [sel, setSel] = useState<Selection>(() => selectionOf(m.groups, edit?.options ?? []))
  const [qty, setQty] = useState(edit?.qty ?? 1)
  const [note, setNote] = useState(edit?.note ?? '')
  const [mate, setMate] = useState<MenuItem | null>(null)
  const [both, setBoth] = useState(false)

  // What others order with it, else the house pair: a cup for a plate and a plate for a cup.
  useEffect(() => {
    if (!menu || edit || free) return
    let live = true
    pairsFor(ctx.outlet, m.id).catch(() => []).then((ids) => {
      const fits = [...ids, ...PAIR_IDS.filter((id) => menu.get(id)?.kind !== m.kind)].map((id) => menu.get(id)).find((x) => x && x.id !== m.id && bag.canQuick(x))
      if (live && fits) setMate(fits)
    })
    return () => { live = false }
  }, [m.id, ctx.outlet]) // eslint-disable-line react-hooks/exhaustive-deps

  const hot = sel.Temperature === 'Hot', options = choicesOf(m.groups, sel)
  const { error } = buildLine(m, sel, qty, note, { isMember: bag.isMember })
  const red = bag.redeem(m), add = both && mate ? priceOf(mate, [], false, bag.isMember) : 0
  const total = priceOf(m, options, !!free, bag.isMember) * (free ? 1 : qty) + add
  const pick = (g: MenuItem['groups'][number], name: string, on: boolean) => setSel((s) => { const n = { ...s }; if (on) n[g.name] = name; else if (!g.required) delete n[g.name]; return n })
  const finish = (problem: string | null) => { if (problem) toast(problem, 3000); else { onClose(); onDone?.() } }
  const save = () => finish(free ? bag.redeemOne(m, sel, note) : edit ? bag.update(edit.key, m, sel, qty, note) : bag.add(m, sel, qty, note, both && mate ? mate : undefined))
  const label = !m.available ? 'Sold out today' : error ?? (free ? `Use ${m.pts} points${total ? ` and ${rp(total)}` : ''}` : `${edit ? 'Update' : both && mate ? 'Add both' : 'Add'}, ${rp(total)}`)

  return (
    <Sheet title={m.name} onClose={onClose} footRow
      picture={<div className="pimg">{m.img ? <img src={m.img} alt="" /> : <Dots />}</div>}
      foot={<>{!free && <Qty value={qty} onChange={(d) => setQty(qty + d)} />}<button type="button" className="btn" disabled={!m.available || !!error || (free && red.kind !== 'ok')} onClick={save}>{label}</button></>}>
      <h2 className="pn">{m.name}</h2>
      {m.desc && <p className="mut">{m.desc}</p>}
      {memberOff(m) > 0 && !free && <Price m={m} member={bag.isMember} />}
      {m.groups.map((g) => (
        <fieldset key={g.name} disabled={g.name === 'Ice' && hot}>
          <legend>{g.name === 'Ice' ? 'Ice level' : g.name}{!g.required && <span className="mut sm"> Optional</span>}</legend>
          <div className="seg">
            {g.choices.map((c) => (
              <label key={c.name}>
                <input type={g.required ? 'radio' : 'checkbox'} name={g.name} aria-label={c.name + (c.price ? `, ${rp(c.price)} more` : '')} checked={sel[g.name] === c.name && !(g.name === 'Ice' && hot)} onChange={(e) => pick(g, c.name, e.target.checked)} />
                {c.name.replace(/ (Ice|Sugar|Milk)$/, '')}{c.price > 0 && <small>+{rp(c.price)}</small>}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="nt">Note<textarea className="inp" rows={2} maxLength={MAX_NOTE} placeholder="Warm it up, no straw" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {!edit && !free && m.available && red.kind !== 'none' && (red.kind === 'ok'
        ? <button type="button" className="link" disabled={!!error} onClick={() => finish(bag.redeemOne(m, sel, note))}><span><Icon n="gift" />Redeem one with points</span><span className="tag">{red.pts} points <Icon n="next" /></span></button>
        : red.kind === 'guest' ? <Link className="link" href={joinHref(`/menu/${ctx.outlet}?item=${m.id}`)}><span><Icon n="gift" />Log in to use points for it</span><Icon n="next" /></Link>
        : <p className="link mut"><span><Icon n="gift" />{red.need} more points for a free one</span><span>{red.pts} points</span></p>)}
      {mate && (
        <button type="button" className="with" aria-pressed={both} onClick={() => setBoth(!both)}><Photo src={mate.img} /><span><b>Goes well with it</b><span>{mate.name}, {rp(priceOf(mate, [], false, bag.isMember))}</span></span><i><Icon n={both ? 'check' : 'plus'} /></i></button>
      )}
    </Sheet>
  )
}
