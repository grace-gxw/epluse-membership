import { rp } from '@/lib/money'
import type { SiteSettings } from '@/lib/site-data'
import { capital, count, nth, PHOTOS } from '@/lib/web-data'
import { InlineScript } from './InlineScript'
import { Photo } from './Photo'

// The cups get their stamps from left to right the first time the card is seen. Without this script the card is simply full.
const STAMP = `if(!matchMedia('(prefers-reduced-motion:reduce)').matches){const s=document.querySelector('.stp'),a=s.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:1800,delay:200,fill:'both'})
a.pause();new IntersectionObserver((e,o)=>{if(e.some((x)=>x.isIntersecting)){a.play();o.disconnect()}},{threshold:.7}).observe(s.parentElement)}`

export function Club({ settings: s }: { settings: SiteSettings }) {
  const size = '(max-width: 899px) 100vw, 630px'
  return (
    <section className="club" id="club"><div className="w">
      <h2>{capital(count(s.stampGoal))} cups, {nth(s.stampGoal + 1)} is on us.</h2>
      <div className="kads">
        <div className="kad"><Photo photo={PHOTOS.cardFront} sizes={size} asIs /></div>
        <div className="kad"><Photo photo={PHOTOS.cardBack} sizes={size} asIs /><Photo photo={PHOTOS.cardStamps} sizes={size} asIs className="stp" /></div>
      </div>
      <InlineScript html={STAMP} />
      <div className="c3">
        <div><h3>Free to join</h3><p>Your phone number is your membership.{s.welcomePoints > 0 && ` You start with ${s.welcomePoints} points.`}</p></div>
        <div><h3>Points at every outlet</h3><p>One point for every {rp(s.earnRate).replace('Rp', 'Rp\u00a0')} you spend{s.birthdayPoints > 0 && `, and ${s.birthdayPoints} more in your birthday month`}.</p></div>
        <div><h3>Spend them on the whole thing</h3><p>Points buy a full drink or plate. Stamps are collected at the counter, one per drink.</p></div>
      </div>
    </div></section>
  )
}
