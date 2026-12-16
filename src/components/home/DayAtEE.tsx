/* eslint-disable @next/next/no-img-element */
import { DAY_PHOTOS } from '@/content/home'

/** A slow strip of photographs. The set is written twice (the second copy hidden from readers) so the loop has no seam. */
export function DayAtEE() {
  const fig = (copy: number) => DAY_PHOTOS.map((p, i) => (
    <figure key={`${copy}-${i}`} className={`ga85-f ga85-${i % 3}`}>
      <img loading="lazy" decoding="async" src={p.src} alt={copy ? '' : p.alt} aria-hidden={copy ? true : undefined} />
    </figure>
  ))
  return (
    <section className="ga85" aria-label="A day at E+E">
      <div className="ga85-hd"><h2>A day at <i>E+E.</i></h2><p>From the first shot to the last table, at every E+E.</p></div>
      <div className="ga85-v"><div className="ga85-t">{fig(0)}{fig(1)}</div></div>
    </section>
  )
}
