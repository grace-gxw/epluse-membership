/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'

// Small parts that every screen of the app uses.

const ICONS = {
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  cup: <path d="M6 8h12l-1.5 12h-9zM5 5h14v3H5zM8 5l1-2h6l1 2" />,
  order: <path d="M6 4h12v17l-3-2-3 2-3-2-3 2zM9 9h6M9 13h6" />,
  me: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-6 15-6 16 0" /></>,
  qr: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="M5 12l5 5 9-10" />,
  heart: <path d="M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></>,
  gift: <path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C8 9 7 4 10 4c2 0 2 5 2 5s0-5 2-5c3 0 2 5-2 5" />,
  bag: <path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2" />,
  pin: <><path d="M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  star: <path d="M12 4l2.5 5 5.5.8-4 4 1 5.5-5-2.7-5 2.7 1-5.5-4-4 5.5-.8z" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
  seat: <path d="M6 4v9h11M7 13v7M17 13v7M6 13l1-9" />,
}

export function Icon({ n, className = '' }: { n: keyof typeof ICONS; className?: string }) {
  return <svg className={'i ' + className} viewBox="0 0 24 24" aria-hidden="true">{ICONS[n]}</svg>
}

const QUARTERS = ['M52 2A46 46 0 0 1 98 48H52Z', 'M98 52A46 46 0 0 1 52 98V52Z', 'M48 98A46 46 0 0 1 2 52H48Z', 'M2 48A46 46 0 0 1 48 2V48Z']

/** The plus disc of the logo, `n` quarters filled. It marks progress: order steps and tiers. */
export function Disc({ n }: { n: number }) {
  return <svg className="disc" viewBox="0 0 100 100" aria-hidden="true">{QUARTERS.map((d, i) => <path key={i} d={d} className={i < n ? 'f' : ''} />)}</svg>
}

/** A product photo, or the three dots of the logo while there is none. The name always stands next to it, so it stays silent. */
export function Photo({ src, eager }: { src: string | null | undefined; eager?: boolean }) {
  return <span className="ph">{src ? <img src={src} alt="" loading={eager ? undefined : 'lazy'} decoding="async" /> : <Dots />}</span>
}
export const Dots = () => <span className="dots3"><i /><i /><i /></span>

/** The bar on top of every screen without tabs. */
export function Top({ title, back }: { title: string; back: string }) {
  return <header className="top"><Link className="ic" href={back} aria-label="Back"><Icon n="back" /></Link><h1>{title}</h1></header>
}
