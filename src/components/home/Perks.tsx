'use client'
/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { DAY_PHOTOS, PERK_CARDS } from '@/content/home'
import { rp } from '@/lib/money'
import type { SiteSettings } from '@/lib/site-data'
import { Chapter } from './Chapter'
import { useCountUp } from './useCountUp'

const i = (n: number) => ({ '--i': n }) as React.CSSProperties

type Props = { settings: Pick<SiteSettings, 'earnRate' | 'pointsDivisor' | 'tiers' | 'welcomePoints' | 'expiryMonths'>; photos: string[]; member: { tier: string; lifetime: number } | null }

export function Perks({ settings: s, photos, member }: Props) {
  const router = useRouter()
  const root = useRef<HTMLElement>(null)
  useCountUp(root)
  const to = member ? '/me/perks' : '/join'
  const top = Math.max(...s.tiers.map((t) => t[1]), 1)
  const lifetime = member?.lifetime ?? 0
  const cards: [number, string, string][] = [
    [s.welcomePoints, 'Just for getting in.', 'Welcome points on your first visit.'],
    [1, `For every ${rp(s.earnRate)} you pay.`, `Spend ${rp(s.earnRate * 5)}, get 5 pts. At every E+E.`],
    [30, 'A coffee, on points.', `Points buy a whole item, never money off. Each item's price is its ingredient cost ÷ ${s.pointsDivisor}.`],
  ]
  return (
    <section className="g-why" id="perks" ref={root}><div className="e-w">
      <Chapter n="05" title="More reasons to come back" />
      <h2 className="e-h2" aria-label="Good days add up."><span className="m-ln"><span style={i(0)}>Good days</span></span><span className="m-ln"><span style={i(1)}><i>add up.</i></span></span></h2>
      <div className="zw-ph" aria-hidden="true">
        {photos.map((p, k) => <img key={p} className={`zw-i${k}`} loading="lazy" src={p} alt="" />)}
        <img className="zw-x" loading="lazy" src={DAY_PHOTOS[0].src} alt="" />
      </div>
      <div className="g-rs">
        {cards.map(([n, t, d], k) => (
          <div key={k} className="g-r rr"><b><span className="m-ct" data-to={n}>{n}</span><small>{n > 1 ? "pts" : "pt"}</small></b><div><h3>{t}</h3><p>{d}</p></div><span className="e-k">0{k + 1}</span></div>
        ))}
      </div>
      <div className="g-lad m-up">
        <div className="g-lh"><span className="e-k">The ladder</span><span className="mut">{member ? `You are ${member.tier} · ${lifetime} lifetime pts` : 'Lifetime points move you up. Thresholds are set by management.'}</span></div>
        <div className="g-lb"><i style={{ '--w': Math.min(1, lifetime / top) } as React.CSSProperties} />
          {s.tiers.map(([n, v]) => <span key={n} style={{ left: `${(v / top) * 100}%` }} className={lifetime >= v ? 'ok' : ''}><b>{n}</b><em>{v}</em></span>)}
        </div>
      </div>
      <div className="g-pk p-lp"><span className="e-k m-up">Points buy whole items</span><p className="p-rule m-up">Every item on the menu has its own points price: its ingredient cost ÷ {rp(s.pointsDivisor)}, always rounded to a whole number. No money off, just the whole thing, on us.</p></div>
      <div className="g-pk g-pk2"><span className="e-k m-up">And on the house</span>
        <div className="m-stg">
          {PERK_CARDS.map(([t, d], k) => <button key={t} style={i(k)} onClick={() => router.push(to)}><b>{t}</b><span className="mut">{d}</span></button>)}
        </div>
      </div>
      <p className="mut g-fine">Points expire {s.expiryMonths} months after you earn them. Bonus values are set by management, and a perk only shows up once you qualify.</p>
    </div></section>
  )
}
