'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { placeholderImage } from '@/lib/home-data'
import { buildLine, choicesOf, MAX_NOTE, MAX_QTY, memberOff, priceOf, selectionOf, type MenuItem, type Selection } from '@/lib/menu'
import { rp } from '@/lib/money'
import { useReducedMotion } from '@/lib/motion'
import type { BagLine } from '@/lib/pricing'
import { useAddToBag, type MenuCtx } from './useAddToBag'

const noop = () => () => {}

/** The side panel for a drink: its own choices, a note, quantity and the total as it changes. */
export function DrinkPanel({ m, ctx, onClosed, edit }: { m: MenuItem; ctx: MenuCtx; onClosed: () => void; edit?: BagLine }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false) // a portal needs the document
  const reduced = useReducedMotion()
  const bag = useAddToBag(ctx)
  const [on, setOn] = useState(false)
  const [sel, setSel] = useState<Selection>(() => selectionOf(m.groups, edit?.options ?? []))
  const [qty, setQty] = useState(edit?.qty ?? 1)
  const [note, setNote] = useState(edit?.note ?? '')
  const panel = useRef<HTMLElement>(null)
  const closing = useRef(false)

  const close = () => {
    if (closing.current) return
    closing.current = true
    document.documentElement.classList.remove('cz-lock')
    setOn(false)
    setTimeout(onClosed, reduced ? 0 : 420)
  }

  // Slides in on the frame after it is painted; focus moves in and goes back to where it was.
  useEffect(() => {
    if (!mounted) return
    const from = document.activeElement as HTMLElement | null
    document.documentElement.classList.add('cz-lock')
    let r2 = 0
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => { setOn(true); panel.current?.focus({ preventScroll: true }) }) })
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); document.documentElement.classList.remove('cz-lock'); from?.focus?.() }
  }, [mounted])

  if (!mounted) return null

  const hot = sel.Temperature === 'Hot'
  const options = choicesOf(m.groups, sel)
  const { error } = buildLine(m, sel, qty, note, { isMember: bag.isMember })
  const unit = priceOf(m, options, false, bag.isMember)
  const red = bag.redeem(m)

  const pick = (g: MenuItem['groups'][number], name: string, checked: boolean) =>
    setSel((s) => { const n = { ...s }; if (checked) n[g.name] = name; else if (!g.required) delete n[g.name]; return n })
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { close(); return }
    if (e.key !== 'Tab') return
    const f = [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea, a[href]') ?? [])].filter((x) => !x.closest('fieldset:disabled'))
    const first = f[0], last = f[f.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last?.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
  }
  const submit = () => { if (!(edit ? bag.update(edit.key, m, sel, qty, note) : bag.add(m, sel, qty, note))) close() }

  return createPortal(
    <div id="cz" className={`cz${on ? ' on' : ''}`} onKeyDown={keys}>
      <div className="cz-bd" onClick={close} />
      <aside className="cz-p" ref={panel} role="dialog" aria-modal="true" aria-labelledby="czT" tabIndex={-1}>
        <button className="cz-x" type="button" onClick={close} aria-label="Close">×</button>
        <div className="cz-sc">
          <figure className="cz-im"><img src={m.img ?? placeholderImage(m.name)} alt={m.name} /></figure>
          <div className="cz-hd"><span className="cz-k">{m.category}</span><h2 id="czT">{m.name}</h2>
            <div className="cz-pr"><span id="czU">{rp(unit)}</span>{memberOff(m) > 0 && <em>{bag.isMember ? 'Your member price' : 'Member price'}</em>}</div>
            {m.desc && <p className="cz-d">{m.desc}</p>}
          </div>
          <form className="cz-f" onSubmit={(e) => { e.preventDefault(); submit() }}>
            {m.groups.map((g, gi) => {
              const off = g.name === 'Ice' && hot
              return (
                <fieldset key={g.name} className={`cz-g${g.name === 'Ice' ? ' cz-ice' : ''}${off ? ' cz-off' : ''}`} disabled={off}>
                  <div className="cz-gi"><legend>{g.name}</legend><span className="cz-gv" aria-hidden="true">{g.required ? sel[g.name] ?? '' : 'Optional'}</span></div>
                  <div className={`cz-seg${g.choices.length > 3 ? ' c4' : ''}`} role={g.required ? 'radiogroup' : 'group'} aria-label={g.name}>
                    {g.choices.map((c) => {
                      const checked = sel[g.name] === c.name
                      return (
                        <label key={c.name} className={checked ? 'on' : ''}>
                          <input type={g.required ? 'radio' : 'checkbox'} name={`cz${gi}`} checked={checked} onChange={(e) => pick(g, c.name, e.target.checked)} />
                          <span>{c.name}{c.price > 0 && <em>+{rp(c.price)}</em>}</span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              )
            })}
            <label className="cz-n"><span className="cz-k">Anything we should know?</span>
              <textarea rows={2} maxLength={MAX_NOTE} placeholder="Warm it up, no straw…" value={note} onChange={(e) => setNote(e.target.value)} /></label>
          </form>
        </div>
        <div className="cz-ft">
          <div className="cz-sum" id="czS">{options.map((o) => o.choice).join(' · ')}</div>
          {error && <div className="err" role="alert">{error}</div>}
          <div className="cz-ac">
            <div className="cz-q" role="group" aria-label="Quantity">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One less">−</button><b id="czQv">{qty}</b>
              <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="One more">+</button>
            </div>
            <button className="cz-go" type="button" disabled={!!error || !m.available} style={error ? { opacity: 0.45, cursor: 'not-allowed' } : undefined} onClick={submit}>
              {edit ? 'Update order' : 'Add to order'}<span id="czT2">{rp(unit * qty)}</span>
            </button>
          </div>
          {!edit && red.kind !== 'none' && (
            <div className="cz-rd">
              {red.kind === 'guest' && <Link href={`/join?next=${encodeURIComponent(`/menu/${ctx.outlet}`)}`} onClick={close}>Get in to collect points</Link>}
              {red.kind === 'short' && <span>{red.need} more pts to redeem this</span>}
              {red.kind === 'ok' && (error
                ? <span>{error}</span>
                : <a href="#" onClick={(e) => { e.preventDefault(); if (!bag.redeemOne(m, sel)) close() }}>Or redeem one for {red.pts} pts</a>)}
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  )
}
