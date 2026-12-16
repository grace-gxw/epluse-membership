'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { HERO_SLIDES as S, RING_TEXT } from '@/content/home'
import { useBag } from '@/lib/bag'
import { useReducedMotion } from '@/lib/motion'
import { Orbit } from './Orbit'

const SLIDE_MS = 6000
const pad = (i: number) => String(i + 1).padStart(2, '0')

export function Hero({ member, welcomePoints }: { member: boolean; welcomePoints: number }) {
  const router = useRouter()
  const [bag] = useBag()
  const reduced = useReducedMotion()
  const [i, setI] = useState(0)
  const [touched, setTouched] = useState(false)

  // Advance every 6 s; a tap on the contact sheet restarts the count. Under reduced motion the photographs only change on a tap.
  useEffect(() => {
    if (reduced) return
    const t = setTimeout(() => { setTouched(true); setI((n) => (n + 1) % S.length) }, SLIDE_MS)
    return () => clearTimeout(t)
  }, [i, reduced])

  const order = () => {
    if (bag.outlet) router.push(`/menu/${bag.outlet}`)
    else document.getElementById('outlets')?.scrollIntoView()
  }
  const go = (n: number) => { setTouched(true); setI(n) }

  return (
    <section className="t-hero r-hero" id="top" aria-label="Good days start here. E+E Members Club">
      <div className="t-meta r-up" style={{ '--d': 1 } as React.CSSProperties}><span>E+E Coffee Kitchen</span><span>Coffee and Kitchen · Jakarta</span></div>
      <div className="t-copy">
        <div className="th86" role="tablist" aria-label="Photographs">
          {S.map((o, k) => (
            <button key={k} className={`th86-b${k === i ? ' on' : ''}`} role="tab" aria-selected={k === i} aria-label={o.cap} onClick={() => go(k)}>
              <img src={o.src} alt="" style={{ objectPosition: o.pos }} />
            </button>
          ))}
          <span className="th86-c" id="th86c">{S[i].cap}</span>
        </div>
        <div className="h90-row">
          <Orbit name="orb-hero" />
          <span className="h92 h92-ring" aria-hidden="true">
            <svg className="h92-rt" viewBox="0 0 200 200">
              <defs><path id="h92p" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" /></defs>
              <text><textPath href="#h92p" textLength="500">{RING_TEXT}</textPath></text>
            </svg>
            <i className="h92-c"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 5.6 2.4 8.6 10.5 10.5-8.1 1.9-9.9 4.9-10.5 10.5C11.4 16.9 9.6 13.9 1.5 12 9.6 10.1 11.4 7.1 12 1.5z" fill="currentColor" /></svg></i>
          </span>
        </div>
        <h1 className="t-h"><span className="r-l"><span>Good days</span></span><span className="r-l"><span>start here.</span></span></h1>
        <p className="t-p r-up" style={{ '--d': 4 } as React.CSSProperties}>Coffee you come back for, something sweet on the side, and one pass that remembers you at every E+E.</p>
        <div className="t-ct r-up" style={{ '--d': 5 } as React.CSSProperties}>
          <button className="t-btn" onClick={order}><span>Order now</span><span className="t-ar" aria-hidden="true">→</span></button>
          <Link className="t-lk" href={member ? '/me' : '/join'}>{member ? 'Open my pass' : 'Join the club'}</Link>
        </div>
        {!member && <p className="t-fine r-up" style={{ '--d': 6 } as React.CSSProperties}>Free to join. {welcomePoints} points on your first day.</p>}
      </div>
      <figure className="t-ph os r-up" style={{ '--d': 2 } as React.CSSProperties} aria-roledescription="slideshow" aria-label="E+E outlets">
        <div className="t-fr os-fr">
          {S.map((o, k) => (
            <img key={k} className={`os-i${k === i ? ' on' : ''}`} {...(k ? { loading: 'lazy' as const, decoding: 'async' as const } : { fetchPriority: 'high' as const })}
              src={o.src} alt={o.alt} width={o.w} height={o.h} style={{ objectPosition: o.pos }} />
          ))}
        </div>
        <figcaption className="os-cap">
          <span className="os-n"><b id="osN">{pad(i)}</b> / {pad(S.length - 1)}</span>
          <span className="os-bar"><i id="osBar" key={i} /></span>
          <span className={`os-c${touched ? ' in' : ''}`} id="osC" key={`c${i}`} aria-live="polite">{S[i].cap}</span>
        </figcaption>
      </figure>
    </section>
  )
}
