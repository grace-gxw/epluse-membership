'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useSyncExternalStore } from 'react'
import { useBag } from '@/lib/bag'
import { buildLine, choicesOf, MAX_NOTE, MAX_QTY, memberOff, priceOf, selectionOf, type MenuItem, type Selection } from '@/lib/menu'
import { rp } from '@/lib/money'
import type { BagLine } from '@/lib/pricing'
import { useAddToBag, type MenuCtx } from './useAddToBag'

const noop = () => () => {}
const search = () => location.search

/** Everything on a product page from the price down. Opened from the bag with ?edit=<line key>, it edits that line instead. */
export function ProductForm(p: { m: MenuItem; ctx: MenuCtx; outletName: string }) {
  const [bag] = useBag()
  const key = new URLSearchParams(useSyncExternalStore(noop, search, () => '')).get('edit')
  const edit = key ? bag.lines.find((l) => l.key === key && l.productId === p.m.id && !l.free) : undefined
  return <ProductFormBody key={edit?.key ?? 'new'} {...p} edit={edit} />
}

function ProductFormBody({ m, ctx, outletName, edit }: { m: MenuItem; ctx: MenuCtx; outletName: string; edit?: BagLine }) {
  const router = useRouter()
  const bag = useAddToBag(ctx)
  const [sel, setSel] = useState<Selection>(() => selectionOf(m.groups, edit?.options ?? []))
  const [qty, setQty] = useState(edit?.qty ?? 1)
  const [note, setNote] = useState(edit?.note ?? '')
  const options = choicesOf(m.groups, sel)
  const { error } = buildLine(m, sel, qty, note, { isMember: bag.isMember })
  const unit = priceOf(m, options, false, bag.isMember)
  const off = memberOff(m)
  const red = bag.redeem(m)
  const blocked = !m.available || !!error

  const pick = (g: MenuItem['groups'][number], name: string, checked: boolean) =>
    setSel((s) => { const n = { ...s }; if (checked) n[g.name] = name; else if (!g.required) delete n[g.name]; return n })
  const join = `/join?next=${encodeURIComponent(`/menu/${ctx.outlet}/${m.id}`)}`

  return (
    <>
      <div className="sf o-pp" id="pp">{rp(unit)}</div>
      {off > 0 && (
        <div className="c-mpl">{bag.isMember ? `Member price. Regular ${rp(m.price)}.` : <>Members pay {rp(m.price - off)}. <Link href={join}>Get in</Link></>}</div>
      )}
      <p className="mut o-desc">{m.desc ?? 'Description coming from the E+E team.'}</p>
      <div className="o-meta"><span>{m.available ? 'Available today at ' + outletName : 'Sold out today'}</span><span>Prep time confirmed by the outlet</span></div>
      <form id="pf" onSubmit={(e) => {
        e.preventDefault()
        if (blocked) return
        if (edit) { if (!bag.update(edit.key, m, sel, qty, note)) router.push('/bag') }
        else if (!bag.add(m, sel, qty, note)) router.push(`/menu/${ctx.outlet}`)
      }}>
        {m.groups.map((g, gi) => (
          <fieldset className="o-og" key={g.name}><legend>{g.name} <span>{g.required ? 'Pick one' : 'Optional'}</span></legend>
            {g.choices.map((c) => (
              <label key={c.name}>
                <input type={g.required ? 'radio' : 'checkbox'} name={`g${gi}`} checked={sel[g.name] === c.name} onChange={(e) => pick(g, c.name, e.target.checked)} />
                <span>{c.name}</span><em>{c.price ? '+' + rp(c.price) : ''}</em>
              </label>
            ))}
          </fieldset>
        ))}
        <label className="o-note"><span className="lb">Anything we should know?</span>
          <textarea id="pn" maxLength={MAX_NOTE} rows={2} placeholder="Less ice, warm it up, no cutlery…" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="o-qa">
          <div className="o-qty" role="group" aria-label="Quantity">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One less">−</button><b id="pqv">{qty}</b>
            <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="One more">+</button>
          </div>
          <button className="btn" disabled={blocked} type="submit">{edit ? 'Update bag' : 'Add to bag'} · <span id="pt">{rp(unit * qty)}</span></button>
        </div>
        {error && m.available && <div className="err" role="alert">{error}</div>}
      </form>
      {red.kind !== 'none' && (
        <div className="p-rd">
          <div><span className="lb">Or with points</span><b>{red.pts} pts</b></div>
          {red.kind === 'guest'
            ? <Link className="e-l" href={join}>Get in to collect points</Link>
            : <button type="button" className="btn al" disabled={red.kind !== 'ok' || blocked}
                onClick={() => bag.redeemOne(m, sel)}>
                {red.kind === 'ok' ? `Redeem for ${red.pts} pts` : `${red.need} more pts to redeem`}</button>}
          <p className="y-fn">Points buy the whole item. Paid options are charged as usual. Free items do not earn points.</p>
        </div>
      )}
    </>
  )
}
