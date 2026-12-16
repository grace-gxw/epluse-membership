import { Fragment } from 'react'
import { BAND_WORDS } from '@/content/home'

const Star = () => (
  <svg className="mq80-s" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 1.5c.6 5.2 2.6 8.6 10.5 10.3-7.6 1.6-9.6 5-10.4 10.7-.8-5.6-2.9-9.1-10.6-10.6C9.3 10.2 11.3 6.8 12 1.5z" />
  </svg>
)

/** The running text under the hero. The strip is written twice so the loop has no seam. */
export function RunningBand() {
  return (
    <div className="mq80" aria-label={BAND_WORDS.join(', ')}>
      <div className="mq80-t" aria-hidden="true">
        {[0, 1].flatMap((copy) => BAND_WORDS.map((w, i) => (
          <Fragment key={`${copy}-${w}`}><span className={i % 2 ? 'u' : ''}>{w}</span><Star /></Fragment>
        )))}
      </div>
    </div>
  )
}
