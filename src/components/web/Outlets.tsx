import type { OutletRow } from '@/lib/file-data'
import { capital, count, hours, PHOTOS } from '@/lib/web-data'
import { Photo } from './Photo'

/** A search by name: there are no checked addresses yet. */
const mapUrl = (o: OutletRow) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`E+E Coffee Kitchen ${o.short_name} ${o.city}`)

export function Outlets({ outlets }: { outlets: OutletRow[] }) {
  return (
    <section className="out w" id="outlets">
      <div className="ot">
        <h2>{capital(count(outlets.length))} {outlets.length === 1 ? 'place' : 'places'} to sit down</h2>
        <ul className="places">
          {outlets.map((o) => {
            const open = hours(o)
            return <li key={o.id}><a href={mapUrl(o)} target="_blank" rel="noopener"><b>{o.short_name}</b><span>{o.name}{o.city !== o.short_name && `, ${o.city}`}{open && <>. <span>{open}</span></>}</span><em>Open in Maps</em></a></li>
          })}
        </ul>
      </div>
      <div className="op">
        <figure><Photo photo={PHOTOS.gmp} sizes="(max-width: 899px) 100vw, 710px" /><figcaption>Gajah Mada Plaza</figcaption></figure>
        <figure><Photo photo={PHOTOS.trisakti} sizes="(max-width: 899px) 50vw, 350px" /><figcaption>Trisakti</figcaption></figure>
        <figure><Photo photo={PHOTOS.inside} sizes="(max-width: 899px) 50vw, 350px" /><figcaption>Inside E+E</figcaption></figure>
      </div>
    </section>
  )
}
