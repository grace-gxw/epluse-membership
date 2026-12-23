'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Cart } from '@/components/checkout/Cart'
import { storesHref } from '@/components/site/nav'
import { Disc, Icon, Photo } from '@/components/site/ui'
import { STAMP_CUPS } from '@/content/brand'
import { NEW_IDS } from '@/content/home'
import { useBag } from '@/lib/bag'
import { LAST_OUTLET, remember } from '@/lib/device'
import { flatItems, searchMenu, type MenuCategory, type MenuData, type MenuItem } from '@/lib/menu'
import { ItemSheet } from './ItemSheet'
import { Price } from './Price'
import type { MenuCtx } from './useAddToBag'

/** Drawn cups of the stamp card for the drinks, by category name; [cup, height]. */
const CUPS: [RegExp, number, number][] = [[/non.?coffee/i, 9, 34], [/signature/i, 3, 28], [/matcha/i, 8, 21], [/tea/i, 7, 28], [/spark/i, 5, 32], [/coffee/i, 0, 20]]
const FRIES = <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 18L10 6l4-1 2 12M17 17L17 3h4v14M23 17l3-13 4 1-3 13" fill="#b9793f" stroke="#4a2716" /><path d="M8 17c7 4 17 4 24 0l-3 19H11z" fill="#fff" stroke="#4a2716" /></svg>

function CategoryIcon({ c }: { c: MenuCategory }) {
  if (c.items.every((i) => i.kind === 'food')) return FRIES
  const [, cup, height] = CUPS.find(([r]) => r.test(c.name)) ?? [null, 4, 34]
  return <img src={STAMP_CUPS[cup].on} alt="" style={{ height, width: 'auto' }} />
}

type Wait = { closed: string | null; queue: number | null; minutes: number }
const COUNT = ['No new cups', 'One new cup', 'Two new cups', 'Three new cups', 'Four new cups']

/** The menu of one store: who waits before you, the categories on the left that follow the list, and one panel for every item. */
export function MenuView({ menu, ctx, wait, usual, open, category }: { menu: MenuData; ctx: MenuCtx; wait: Wait; usual: number[]; open: number | null; category: string | null }) {
  const [bag] = useBag()
  const [q, setQ] = useState<string | null>(null) // null: the search field is away
  const [shown, setShown] = useState(open)
  const [at, setAt] = useState(0)
  const list = useRef<HTMLDivElement>(null), rail = useRef<HTMLElement>(null)
  const items = useMemo(() => new Map(flatItems(menu).map((i) => [i.id, i])), [menu])
  // What has a photo comes first.
  const cats = useMemo(() => menu.categories.map((c) => ({ ...c, items: [...c.items].sort((a, b) => Number(!!b.img) - Number(!!a.img)) })), [menu])
  const pick = (ids: number[]) => ids.map((id) => items.get(id)).filter((i) => !!i)
  const usuals = pick(usual), fresh = pick(NEW_IDS), first = usuals.length || fresh.length ? 1 : 0
  const found = q?.trim() ? searchMenu(cats, q).flatMap((c) => c.items) : null
  const member = !!ctx.member

  const sections = () => [...(list.current?.querySelectorAll<HTMLElement>(':scope > section') ?? [])]
  const jump = (i: number, smooth: boolean) => {
    const s = sections()[i]
    if (s) list.current!.scrollTo({ top: s.offsetTop, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
  }
  const spy = () => {
    const l = list.current!
    let on = 0
    if (l.scrollTop + l.clientHeight >= l.scrollHeight - 2) on = sections().length - 1
    else sections().forEach((s, i) => { if (s.offsetTop <= l.scrollTop + 60) on = i })
    setAt(on)
  }
  useEffect(() => { remember(LAST_OUTLET, ctx.outlet) }, [ctx.outlet])
  // A promo opens the menu at its category.
  useEffect(() => { const i = menu.categories.findIndex((c) => c.name === category); if (i >= 0) jump(i + first, false) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rail.current?.children[at]?.scrollIntoView({ block: 'nearest' }) }, [at])

  const close = () => {
    setShown(null)
    if (location.search) history.replaceState(null, '', location.pathname) // the link that opened it had ?item=
  }
  const row = (m: MenuItem) => (
    <li key={m.id}>
      <button type="button" className={'it' + (m.available ? '' : ' off')} aria-haspopup="dialog" onClick={() => setShown(m.id)}>
        <Photo src={m.img} />
        <span><b>{m.name}</b>{m.isNew && <span className="tag">New</span>}{m.desc && <span className="ds">{m.desc}</span>}
          <span className="row sp"><Price m={m} member={member} />{m.available ? <span className="pl"><Icon n="plus" /></span> : <span className="mut sm">Sold out today</span>}</span></span>
      </button>
    </li>
  )
  const railButton = (i: number, name: string, icon: React.ReactNode) => (
    <button key={name} type="button" className={i === at && !found ? 'on' : ''} aria-current={i === at && !found ? 'true' : undefined}
      onClick={() => { if (q !== null) { setQ(null); requestAnimationFrame(() => jump(i, false)) } else jump(i, true) }}><span className="ri">{icon}</span>{name}</button>
  )
  const item = shown === null ? undefined : items.get(shown)

  return (
    <div className={'menu' + (bag.lines.length ? ' has-bag' : '')}>
      <div className="mh">
        <div className="row sp"><h1>Pickup</h1><button type="button" className="ic" aria-label="Search the menu" aria-expanded={q !== null} onClick={() => setQ(q === null ? '' : null)}><Icon n={q === null ? 'search' : 'close'} /></button></div>
        <Link className="store" href={storesHref({ next: `/menu/${ctx.outlet}` })} aria-label={`${menu.outlet.name}, ${menu.outlet.sub}. Change store`}><Icon n="pin" /><span>{menu.outlet.name}, {menu.outlet.sub}</span><Icon n="next" /></Link>
        <div className="wait">
          {!wait.closed && wait.queue !== null && <i style={{ width: `${Math.min(100, (wait.queue / 15) * 100)}%` }} />}
          <span>{wait.closed ? `${wait.closed}. You can look around.` : <>{wait.queue ? <><b>{wait.queue}</b> {wait.queue === 1 ? 'cup' : 'cups'} ahead of you, about </> : wait.queue === 0 ? 'No queue, about ' : 'Ready in about '}<b>{wait.minutes}</b> minutes</>}</span>
        </div>
        {q !== null && <input className="srch" type="search" autoFocus placeholder="Latte, matcha, fries" aria-label="Search the menu" value={q} onChange={(e) => { setQ(e.target.value); list.current?.scrollTo(0, 0) }} />}
      </div>
      <div className="split">
        <nav className="rail" aria-label="Menu categories" ref={rail}>
          {first > 0 && railButton(0, 'For you', <Disc n={4} />)}
          {cats.map((c, i) => railButton(i + first, c.name, <CategoryIcon c={c} />))}
        </nav>
        <div className="list" ref={list} onScroll={spy} tabIndex={-1}>
          {found ? <><h2 role="status">{found.length ? 'Results' : 'Nothing by that name'}</h2>{found.length ? <ul>{found.map(row)}</ul> : <p className="mut">Try a shorter word, like latte or rice.</p>}</> : <>
            {first > 0 && (
              <section aria-label="For you">
                {usuals.length > 0 && <><h2>Your usuals</h2><ul>{usuals.map(row)}</ul></>}
                {fresh.length > 0 && (
                  <div className="feat"><h2>New this season</h2><p className="sm">{fresh.every((i) => i.kind === 'drink') && COUNT[fresh.length] ? `${COUNT[fresh.length]} on the bar.` : 'Just added to the menu.'}</p>
                    <ul>{fresh.map((m) => <li key={m.id}><button type="button" className={m.available ? '' : 'off'} aria-haspopup="dialog" onClick={() => setShown(m.id)}><Photo src={m.img} /><span>{m.name}<span className="mut">{m.available ? <Price m={m} member={member} /> : 'Sold out today'}</span></span></button></li>)}</ul>
                  </div>
                )}
              </section>
            )}
            {cats.map((c) => <section key={c.name} aria-label={c.name}><h2>{c.name}</h2><ul>{c.items.map(row)}</ul></section>)}
          </>}
        </div>
      </div>
      <Cart />
      {item && <ItemSheet key={item.id} m={item} ctx={ctx} menu={items} onClose={close} />}
    </div>
  )
}
