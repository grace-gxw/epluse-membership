import { capital, count, PHOTOS, type Pictured } from '@/lib/web-data'
import { Photo } from './Photo'

export function Cups({ cups }: { cups: Pictured[] }) {
  if (!cups.length) return null
  return (
    <section className="bar" id="bar">
      <div className="w head"><h2>New at the bar</h2><p>{capital(count(cups.length))} {cups.length === 1 ? 'cup' : 'cups'} for this season, all poured over ice.</p></div>
      <div className="cups4">
        {cups.map((c) => <article key={c.id}><Photo photo={{ src: c.image, w: 960, h: 1200, alt: c.name }} sizes="(max-width: 899px) 50vw, 25vw" /><h3>{c.name}</h3><p>{c.text}</p><b>{c.price}</b></article>)}
      </div>
    </section>
  )
}

export function Kitchen({ plates }: { plates: Pictured[] }) {
  return (
    <section className="kit w" id="kitchen">
      <figure className="case"><Photo photo={PHOTOS.case} sizes="(max-width: 899px) 120vw, 850px" /></figure>
      <div className="kt">
        <h2>Then the kitchen</h2>
        <p>Fries for the table, fish and chips for lunch, and a cake case that makes the choice hard. Cakes and pastries are served at the counter.</p>
        <div className="k3">
          {plates.map((p) => <figure key={p.id}><Photo photo={{ src: p.image, w: 960, h: 1200, alt: '' }} sizes="(max-width: 899px) 33vw, 170px" /><figcaption>{p.name}<br /><span>{p.price}</span></figcaption></figure>)}
        </div>
      </div>
    </section>
  )
}
