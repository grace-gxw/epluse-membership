import { count, PHOTOS } from '@/lib/web-data'
import { AppButton } from './AppButton'
import { Photo } from './Photo'

const SIZES = '(max-width: 899px) 66vw, 44vw' // both are cut to fit, so they are drawn wider than their half

export function Hero({ outlets, cups }: { outlets: number; cups: boolean }) {
  return (
    <section className="hero">
      <div className="ht">
        <h1>Good days start here.</h1>
        <p>Coffee from the bar, something good from the kitchen, at {count(outlets)} E+E outlets in and around Jakarta.</p>
        <div className="cta"><AppButton laptop="Order from your phone" /><a className="lk" href="#outlets">Find an outlet</a></div>
      </div>
      <div className="pair">
        <a href={cups ? '#bar' : '#menu'}><Photo photo={PHOTOS.pour} sizes={SIZES} first /><span>From the bar</span></a>
        <a href="#kitchen"><Photo photo={PHOTOS.toast} sizes={SIZES} first /><span>From the kitchen</span></a>
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" /><path d="M53 5a45 45 0 0 1 42 42H53zM95 53a45 45 0 0 1-42 42V53zM47 95A45 45 0 0 1 5 53h42zM5 47A45 45 0 0 1 47 5v42z" /></svg>
      </div>
    </section>
  )
}
