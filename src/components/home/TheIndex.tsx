'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { Fragment, useEffect, useRef, useState } from 'react'
import { useBag } from '@/lib/bag'
import { itemHref, viewFor, type HomeData } from '@/lib/home-data'
import { useReducedMotion } from '@/lib/motion'
import { toast } from '@/lib/toast'
import { Chapter } from './Chapter'

const d = (n: number) => ({ '--d': n }) as React.CSSProperties

/** The whole menu as one line of type per category. On a mouse, pointing at an item shows its photograph beside the cursor. */
export function TheIndex({ home, defaultOutlet }: { home: Pick<HomeData, 'byOutlet' | 'outlets'>; defaultOutlet: string }) {
  const [bag] = useBag()
  const reduced = useReducedMotion()
  const { index } = viewFor(home, bag.outlet, defaultOutlet).view
  const outlets = home.outlets.length
  const [pv, setPv] = useState<{ src: string; cat: string } | null>(null) // the last photograph shown, kept while the card fades out
  const [on, setOn] = useState(false)
  const [hv, setHv] = useState(false)
  const card = useRef<HTMLDivElement>(null)

  // The card follows the pointer, tilting a little with its position.
  const place = (cx: number, cy: number) => {
    const v = card.current
    if (!v) return
    const w = v.offsetWidth, h = v.offsetHeight
    const x = Math.min(innerWidth - w - 20, cx + 28), y = Math.max(20, Math.min(innerHeight - h - 20, cy - h * 0.55))
    v.style.transform = `translate3d(${x}px,${y}px,0) rotate(${(cx / innerWidth - 0.5) * 4}deg)`
  }
  const shown = useRef(false)
  useEffect(() => {
    let raf = 0
    const move = (e: MouseEvent) => {
      if (!shown.current) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => place(e.clientX, e.clientY))
    }
    document.addEventListener('mousemove', move, { passive: true })
    return () => { document.removeEventListener('mousemove', move); cancelAnimationFrame(raf) }
  }, [])

  const over = (e: React.MouseEvent, img: string | null, cat: string) => {
    if (reduced || matchMedia('(hover:none)').matches) return // no card that chases the pointer under reduced motion
    setHv(true)
    if (img) setPv({ src: img, cat })
    setOn(!!img)
    shown.current = !!img
    if (img) place(e.clientX, e.clientY)
  }
  const out = () => { setOn(false); setHv(false); shown.current = false }
  const needOutlet = (e: React.MouseEvent) => {
    if (bag.outlet) return
    e.preventDefault()
    toast('Choose an outlet first')
    document.getElementById('outlets')?.scrollIntoView()
  }

  return (
    <section className="xi" id="menu-preview" aria-label="The E+E index">
      <div className="e-w xi-hd"><Chapter n="06" title="The index" />
        <div className="xi-tt">
          <h2 className="xi-h m-up" aria-label="Everything we pour and plate."><span>Everything</span><span><i>we pour</i> &amp; plate.</span></h2>
          <dl className="xi-meta m-up" style={d(2)}>
            <div><dt>Items</dt><dd>{index.items}</dd></div><div><dt>Categories</dt><dd>{index.categories}</dd></div>
            <div><dt>Outlets</dt><dd>{outlets}</dd></div><div><dt>Prices</dt><dd>Rupiah, as listed in store</dd></div>
          </dl>
        </div>
      </div>
      <div className={`e-w xi-body${hv ? ' hv' : ''}`} onMouseLeave={out}>
        {index.groups.map((g) => (
          <div key={g.name} className="xi-g m-up"><span className="xi-c">{g.name}</span>
            <p>
              {g.items.map((p, k) => (
                <Fragment key={p.id}>
                  <Link className={`xi-n ${p.img ? '' : 'np'}`} href={bag.outlet ? itemHref(bag.outlet, p) : '#outlets'} data-id={p.id} onMouseEnter={(e) => over(e, p.img, g.name)} onClick={needOutlet}>
                    {p.name}{!p.img && <span className="xi-o" aria-label="photo to come">◦</span>}<sup>{p.price}</sup>
                  </Link>
                  {k < g.items.length - 1 && <span className="xi-s" aria-hidden="true">/</span>}
                </Fragment>
              ))}
            </p>
          </div>
        ))}
      </div>
      <div className="e-w xi-ft">
        <p className="xi-fn"><span>◦</span> Being photographed. Shown in the menu with its name and price until the photo is ready.</p>
        <Link className="e-l" href={bag.outlet ? `/menu/${bag.outlet}` : '#outlets'} onClick={needOutlet}>Order from the menu <span className="ar">→</span></Link>
      </div>
      <div className={`xi-pv${on ? ' on' : ''}`} id="xipv" ref={card} aria-hidden="true"><img alt="" src={pv?.src} /><span>{pv?.cat}</span></div>
    </section>
  )
}
