'use client'
/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { LOGO } from '@/content/home'
import { placesLine, type OutletLine } from '@/lib/home-data'
import { useReducedMotion } from '@/lib/motion'

/** The outlets as large numbered type. The Luwak follows the pointer; a click wipes the page to black, names the outlet, and opens its menu. */
export function OutletPicker({ outlets }: { outlets: OutletLine[] }) {
  const router = useRouter()
  const reduced = useReducedMotion()
  const [h, setH] = useState<number | undefined>()
  const cur = useRef<HTMLDivElement>(null)

  const go = (o: OutletLine) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    e.preventDefault()
    const src = cur.current
    if (reduced || !src) { router.push(`/menu/${o.id}`); return }
    // The curtain outlives this page, so it is a copy on <body> that lifts once the menu has arrived.
    const c = src.cloneNode(true) as HTMLElement
    c.removeAttribute('id')
    c.querySelector('.ob-cn')!.textContent = o.name
    document.body.appendChild(c)
    void c.offsetWidth
    c.classList.add('on')
    setTimeout(() => {
      router.push(`/menu/${o.id}`)
      const t0 = Date.now()
      const wait = setInterval(() => {
        if (location.pathname === '/' && Date.now() - t0 < 5000) return
        clearInterval(wait)
        scrollTo(0, 0)
        c.classList.add('out')
        setTimeout(() => c.remove(), 700)
      }, 60)
    }, 900)
  }

  return (
    <section className="ob" id="outlets" aria-label="Find your E+E">
      <div className="ob-in">
        <div className="ob-hd"><span className="e-k">Find your E+E</span><span className="ob-logo"><img className="ob-lg" src={LOGO} alt="E+E coffee kitchen" /></span></div>
        <div className="ob-stage" data-h={h}>
          <ol className="ob-list">
            {outlets.map((o, i) => (
              <li key={o.id}>
                <a href={`/menu/${o.id}`} className="ob-o" data-i={i} onClick={go(o)} onMouseEnter={() => setH(i)} onFocus={() => setH(i)}>
                  <span className="ob-no">{String(i + 1).padStart(2, '0')}</span><span className="ob-n">{o.name}</span>
                  <span className="ob-m"><span>{o.city}</span><span>Open for pickup</span></span><span className="ob-ar" aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ol>
          <div className="ob-lw" id="obLw" aria-hidden="true"><span className="ob-lwi"><i className="lw " aria-hidden="true" /></span></div>
        </div>
        <div className="ob-ft"><span>E+E Coffee &amp; Kitchen</span><span>{placesLine(outlets.length)}</span><span>Est. Jakarta</span></div>
      </div>
      <div className="ob-cur" id="obCur" ref={cur} aria-hidden="true"><span className="ob-cl"><i className="lw " aria-hidden="true" /></span><span className="ob-cw">E+E Coffee &amp; Kitchen</span><span className="ob-cn" id="obCn" /></div>
    </section>
  )
}
