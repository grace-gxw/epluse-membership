'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CAKE_STACK, DAY_PHOTOS, ROOM } from '@/content/home'
import { useBag } from '@/lib/bag'
import { itemHref, viewFor, type HomeData, type SweetRow } from '@/lib/home-data'
import { useReducedMotion } from '@/lib/motion'

const d = (n: number) => ({ '--d': n }) as React.CSSProperties
const focus = ({ focus: [x, y, z] }: SweetRow) => ({ objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, '--z': z }) as React.CSSProperties

export function SweetMoments({ home, defaultOutlet }: { home: Pick<HomeData, 'byOutlet'>; defaultOutlet: string }) {
  const router = useRouter()
  const reduced = useReducedMotion()
  const [bag] = useBag()
  const { id: outlet, view: { tabs, signature } } = viewFor(home, bag.outlet, defaultOutlet)
  const [key, setKey] = useState(tabs[0].key)
  const rows = tabs.find((t) => t.key === key)!.rows
  const [on, setOn] = useState<number | undefined>(rows[0]?.id) // the row being pointed at
  const [shown, setShown] = useState<number | undefined>(rows[0]?.id) // the row in the large preview
  const tabEls = useRef<(HTMLButtonElement | null)[]>([])

  // The preview fades out, swaps its picture, and fades back in.
  useEffect(() => {
    if (on === shown) return
    const t = setTimeout(() => setShown(on), reduced ? 0 : 220)
    return () => clearTimeout(t)
  }, [on, shown, reduced])

  const pick = (k: string) => { setKey(k); setOn(tabs.find((t) => t.key === k)!.rows[0]?.id) }
  const keys = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const i = tabs.findIndex((t) => t.key === key), n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length
    pick(tabs[n].key)
    tabEls.current[n]?.focus()
  }
  const preview = rows.find((r) => r.id === shown) ?? rows[0]
  const open = (r: SweetRow) => itemHref(outlet, r)

  return (
    <section className="sw" id="menu-showcase" aria-label="Made for sweet moments"><div className="sw-w">
      <article className="sw-hero" aria-label="Made for sweet moments">
        <div className="sw-hx">
          <h2 className="sw-h sw-h1 m-up" style={d(1)} aria-label="Made for Sweet Moments.">Made for<i>Sweet Moments.</i></h2>
          <p className="sw-p m-up" style={d(2)}>Cake, coffee and a table to stay at.</p>
          <div className="sw-ct m-up" style={d(3)}>
            <button className="t-btn" onClick={() => router.push(`/menu/${outlet}`)}><span>Order a coffee with it</span><span className="t-ar" aria-hidden="true">→</span></button>
            <a className="sw-go" href="#sw-menu" onClick={() => pick('desserts')}>See the desserts</a>
          </div>
        </div>
        <div className="sw-st" aria-hidden="false">
          {CAKE_STACK.map((c) => <figure key={c.cls} className={`${c.cls} k3`}><img decoding="async" src={c.src} alt={c.alt} /></figure>)}
        </div>
        <nav className="sw-cats" aria-label="What E+E serves">
          {tabs.map((t) => <a key={t.key} href="#sw-menu" onClick={() => pick(t.key)}><span>{t.label}</span><i aria-hidden="true">→</i></a>)}
        </nav>
      </article>

      {signature.length > 0 && (
        <section className="sw-sec" aria-label="Signature selection">
          <div className="sw-hd"><span className="sw-k">Signature selection</span><h2 className="sw-h sw-h2 m-up">Three to<br /><i>know us by.</i></h2></div>
          <div className="sw-sg">
            {signature.map((r, n) => {
              const inner = (
                <>
                  <figure className="sw-im"><img loading="lazy" decoding="async" style={focus(r)} src={r.img} alt={r.name} /></figure>
                  <div className="sw-sm"><h3>{r.name}</h3>{r.desc && <p className="dz sw-sd">{r.desc}</p>}<span className="sw-pr">{r.ord ? r.pr : ''}</span></div>
                </>
              )
              return r.ord
                ? <Link key={r.id} href={open(r)} className="sw-si sw-hov m-up" style={d(n)}>{inner}</Link>
                : <div key={r.id} className="sw-si sw-hov m-up" style={d(n)}>{inner}</div>
            })}
          </div>
        </section>
      )}

      <section className="sw-sec" aria-label="The E+E experience">
        <div className="sw-xp" style={{ marginTop: 'clamp(36px,4vw,60px)' }}>
          <div className="sw-xv m-up"><figure className="sw-im"><img loading="lazy" decoding="async" src={ROOM.src} alt={ROOM.alt} width={ROOM.w} height={ROOM.h} /></figure><div className="sw-cap"><span>{ROOM.cap}</span></div></div>
          <div className="sw-xt m-up" style={d(1)}>
            <span className="sw-k">The E+E experience</span>
            <h2 className="sw-h sw-h2" style={{ marginTop: 20 }}>More than<br /><i>a coffee stop.</i></h2>
            <p className="sw-lead">Come for an espresso, stay for a snack, leave with something sweet.</p>
            <div className="sw-ct"><a className="sw-go" href="#outlets">Find your E+E →</a></div>
            <div className="xp85">
              <figure><img loading="lazy" src={DAY_PHOTOS[3].src} alt={DAY_PHOTOS[3].alt} /></figure>
              <figure><img loading="lazy" src={DAY_PHOTOS[2].src} alt={DAY_PHOTOS[2].alt} /></figure>
            </div>
          </div>
        </div>
      </section>

      <section className="sw-sec" id="sw-menu" aria-label="Explore the menu">
        <div className="sw-hd"><span className="sw-k">Explore the menu</span><h2 className="sw-h sw-h2 m-up">What are you<br /><i>in the mood for?</i></h2></div>
        <div className="sw-tabs" role="tablist" aria-label="Menu categories" onKeyDown={keys}>
          {tabs.map((t, n) => (
            <button key={t.key} ref={(el) => { tabEls.current[n] = el }} role="tab" data-k={t.key} aria-selected={t.key === key} tabIndex={t.key === key ? 0 : -1} onClick={() => pick(t.key)}>{t.label}</button>
          ))}
        </div>
        <div className="sw-mx">
          <ul className="sw-ml" id="swml" role="tabpanel">
            {rows.map((r) => {
              const inner = (
                <>
                  <span className="sw-th"><img loading="lazy" style={focus(r)} src={r.img} alt="" /></span>
                  <b>{r.name}{r.desc && <small className="dz sw-d">{r.desc}</small>}</b>
                  <span>{r.pr}</span><i aria-hidden="true">→</i>
                </>
              )
              const cls = `sw-row${r.id === on ? ' on' : ''}`
              return (
                <li key={`${key}-${r.id}`}>
                  {r.ord
                    ? <Link className={cls} href={open(r)} data-i={r.id} onMouseEnter={() => setOn(r.id)} onFocus={() => setOn(r.id)}>{inner}</Link>
                    : <div className={cls} data-i={r.id} onMouseEnter={() => setOn(r.id)}>{inner}</div>}
                </li>
              )
            })}
          </ul>
          {preview && (
            <div className="sw-pv" aria-hidden="true">
              <figure className="sw-im"><img id="swpv" data-i={preview.id} className={on !== shown ? 'fd' : ''} style={focus(preview)} src={preview.img} alt={preview.name} loading="lazy" decoding="async" /></figure>
              <div className="sw-cap"><span id="swpn">{preview.name}</span></div>
            </div>
          )}
        </div>
        <div className="sw-mf"><span /><Link className="sw-go" href={`/menu/${outlet}`}>See the full menu →</Link></div>
      </section>
    </div></section>
  )
}
