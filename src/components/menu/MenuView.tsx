'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Orbit } from '@/components/home/Orbit'
import { RunningBand } from '@/components/home/RunningBand'
import { categoryId, flatItems, searchMenu, type MenuData, type MenuItem } from '@/lib/menu'
import { useReducedMotion } from '@/lib/motion'
import { toast } from '@/lib/toast'
import { DrinkPanel } from './DrinkPanel'
import { Price } from './Price'
import { useAddToBag, type MenuCtx } from './useAddToBag'

type Actions = { open: (m: MenuItem) => void; quick: (m: MenuItem) => boolean }

/** "Add" turns into "Added" for a moment once the item is in the bag. */
function AddButton({ m, act }: { m: MenuItem; act: Actions }) {
  const [ok, setOk] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const click = () => {
    if (m.panel) { act.open(m); return }
    if (!act.quick(m)) return
    setOk(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOk(false), 1400)
  }
  return <button className={`e2-add${ok ? ' ok' : ''}`} aria-label={`Add ${m.name} to bag`} onClick={click}>{ok ? 'Added' : 'Add'}</button>
}

function Card({ m, ctx, member, act }: { m: MenuItem; ctx: MenuCtx; member: boolean; act: Actions }) {
  const href = m.panel ? `/menu/${ctx.outlet}?drink=${m.id}` : `/menu/${ctx.outlet}/${m.id}`
  const go = (e: React.MouseEvent) => { if (m.panel) { e.preventDefault(); act.open(m) } }
  return (
    <article className={`e2-c rv2${m.available ? '' : ' off'}`}>
      <Link href={href} onClick={go} aria-label={m.name}>
        {m.tag && <span className={`tg${m.tag === 'new' ? ' new' : ''}`}>{m.tag === 'new' ? 'New' : 'Signature'}</span>}
        <div className="e2-ph"><img loading="lazy" decoding="async" src={m.img!} alt={m.name} /></div>
      </Link>
      <div className="tx">
        <h3><Link href={href} onClick={go}>{m.name}</Link></h3>
        {m.desc && <p>{m.desc}</p>}
        <div className="ft"><span className="pr"><Price m={m} member={member} /></span>
          {m.available ? <AddButton m={m} act={act} /> : <span className="so">Sold out today</span>}
        </div>
      </div>
    </article>
  )
}

function Row({ m, ctx, member, act }: { m: MenuItem; ctx: MenuCtx; member: boolean; act: Actions }) {
  const href = m.panel ? `/menu/${ctx.outlet}?drink=${m.id}` : `/menu/${ctx.outlet}/${m.id}`
  return (
    <div className="e2-row">
      <Link href={href} onClick={(e) => { if (m.panel) { e.preventDefault(); act.open(m) } }}>{m.name}</Link>
      <span className="pr"><Price m={m} member={member} /></span>
      {m.available ? <AddButton m={m} act={act} /> : <span className="so">Sold out</span>}
    </div>
  )
}

/** The menu of one outlet: search, a category bar that sticks under the header, photo cards and plain rows. */
export function MenuView({ menu, ctx, openDrink }: { menu: MenuData; ctx: MenuCtx; openDrink: number | null }) {
  const reduced = useReducedMotion()
  const bag = useAddToBag(ctx)
  const [q, setQ] = useState('')
  const [panel, setPanel] = useState<number | null>(openDrink)
  const [active, setActive] = useState(0)
  const nav = useRef<HTMLElement>(null)
  const items = useMemo(() => new Map(flatItems(menu).map((i) => [i.id, i])), [menu])
  const cats = searchMenu(menu.categories, q)
  const member = bag.isMember

  const act: Actions = {
    open: (m) => { if (!m.available) toast('Sold out today'); else setPanel(m.id) },
    quick: (m) => bag.quick(m),
  }
  const closed = () => {
    setPanel(null)
    // The link that opened it was ?drink=<id>; leave the address as a plain menu.
    if (new URLSearchParams(location.search).has('drink')) history.replaceState(null, '', location.pathname)
  }

  // The category bar sits just under the header and follows the section being read.
  useEffect(() => {
    const links = () => [...(nav.current?.querySelectorAll<HTMLElement>('a') ?? [])]
    let last = -1
    const update = () => {
      const el = nav.current
      if (!el) return
      const hd = document.getElementById('hd')
      el.style.top = (hd ? Math.max(0, Math.round(hd.getBoundingClientRect().bottom)) : 0) + 'px'
      const ls = links()
      let on = 0
      ls.forEach((a, i) => { const s = document.getElementById(a.getAttribute('href')!.slice(1)); if (s && s.getBoundingClientRect().top < 180) on = i })
      setActive(on)
      if (on !== last && ls[on]) {
        last = on
        const inner = el.querySelector('.nv')!
        inner.scrollTo({ left: ls[on].offsetLeft - inner.clientWidth / 2 + ls[on].clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' })
      }
    }
    let raf = 0
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [cats.length, reduced])

  const panelItem = panel !== null ? items.get(panel) : undefined

  return (
    <div className="e2 e2-menu">
      <section className="e2-mh"><div className="e2-w"><div className="g">
        <div className="tx"><div><h1 className="e2-d">Order ahead, skip the wait.</h1><p className="e2-p">Pickup at {menu.outlet.sub}.</p></div>
          <label className="e2-q"><input className="srch" placeholder="Latte, matcha, fries…" aria-label="Search the menu" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
      </div></div></section>
      <RunningBand />
      <nav className="e2-nav" aria-label="Menu categories" ref={nav}>
        <div className="nv">
          {cats.map((c, i) => (
            <a key={c.name} href={`#${categoryId(c.name)}`} className={i === active ? 'on' : ''}
              onClick={(e) => { e.preventDefault(); document.getElementById(categoryId(c.name))?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) }}>{c.name}</a>
          ))}
        </div>
      </nav>
      {cats.length ? cats.map((c, ci) => {
        const photo = c.items.filter((i) => i.img), plain = c.items.filter((i) => !i.img)
        return (
          <section key={c.name} className="e2-cat" data-alt={ci % 2} id={categoryId(c.name)}><div className="e2-w">
            <div className="hd rv2"><div className="t"><h2 className="e2-h">{c.name}</h2><span className="e2-cn">{photo.length} {photo.length === 1 ? 'item' : 'items'}</span></div></div>
            {photo.length > 0 && <div className="e2-grid">{photo.map((m) => <Card key={m.id} m={m} ctx={ctx} member={member} act={act} />)}</div>}
            {plain.length > 0 && (
              <div className="e2-also">
                {photo.length > 0 && <span className="e2-lab">Also on the menu</span>}
                {plain.map((m) => <Row key={m.id} m={m} ctx={ctx} member={member} act={act} />)}
              </div>
            )}
          </div></section>
        )
      }) : (
        <div className="e2-w e2-none"><div className="e2-mas sm"><Orbit name="e2o" /></div><h2 className="e2-h">Nothing by that name.</h2>
          <p className="e2-p" style={{ marginTop: 10 }}>Try a shorter word, like &quot;latte&quot; or &quot;rice&quot;.</p></div>
      )}
      {panelItem && <DrinkPanel key={panelItem.id} m={panelItem} ctx={ctx} onClosed={closed} />}
    </div>
  )
}
