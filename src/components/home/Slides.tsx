'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export type Slide = { img: string; title: string; text: string; href: string; dark?: boolean }

/** The photos on top of Home. They change by themselves until somebody touches them, and never when the phone asks for less motion. */
export function Slides({ slides }: { slides: Slide[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el || slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (document.hidden) return
      el.scrollTo({ left: ((Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length) * el.clientWidth, behavior: 'smooth' })
    }, 5000)
    const stop = () => clearInterval(timer)
    for (const e of ['pointerdown', 'pointerenter', 'focusin', 'wheel']) el.addEventListener(e, stop, { passive: true, once: true })
    return stop
  }, [slides.length])
  return (
    <div className="hero">
      <div className="slides" ref={box} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {slides.map((s, i) => (
          <Link key={s.img} href={s.href} className={s.dark ? 'dk' : ''}><img src={s.img} alt="" loading={i ? 'lazy' : undefined} fetchPriority={i ? undefined : 'high'} /><span><b>{s.title}</b>{s.text}</span></Link>
        ))}
      </div>
      <div className="pips" aria-hidden="true">{slides.map((s, i) => <i key={s.img} className={i === at ? 'on' : ''} />)}</div>
    </div>
  )
}
