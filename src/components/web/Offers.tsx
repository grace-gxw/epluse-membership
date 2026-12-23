import type { WebData } from '@/lib/web-data'
import { Photo } from './Photo'

export function Offers({ season, offers }: Pick<WebData, 'season' | 'offers'>) {
  if (!season) return null
  return (
    <section className="offers" id="offers"><div className="w">
      <div className="head"><h2>{season.title}</h2><p>{season.dates}. One offer per order.</p></div>
      <div className="o3">
        {offers.map((o) => (
          // The title below says what the picture says, so the picture needs no words of its own.
          <a key={o.id} href={o.href}><Photo photo={{ src: o.image, w: 1170, h: 658, alt: '' }} sizes="(max-width: 899px) 100vw, 420px" asIs /><h3>{o.title}</h3><p>{o.dates}<br />{o.covers}</p></a>
        ))}
      </div>
    </div></section>
  )
}
