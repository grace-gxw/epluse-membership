/* eslint-disable @next/next/no-img-element */

/** The printed E+E stamp card has ten cups. After each stamp, this is where the coloured cups end (the gap before the next cup), in % of its width. */
const CUT = [0, 14.3, 24.3, 33.9, 42.2, 51.1, 59.8, 68.2, 77.2, 86.1, 100]

export function CardFront() {
  return <span className="sc-face"><img src="/assets/card/front.webp" width={1200} height={750} alt="" loading="lazy" /></span>
}

/** The other side. A cup turns brown when it has its stamp; the coloured cups are a second picture on top, cut off after the last stamp. */
export function CardCups({ stamps }: { stamps: number }) {
  return (
    <span className="sc-face">
      <img src="/assets/card/back.webp" width={1200} height={750} alt="" />
      {stamps > 0 && <img className="sc-on" src="/assets/card/stamps.webp" alt="" style={{ clipPath: `inset(0 ${100 - CUT[Math.min(stamps, 10)]}% 0 0)` }} />}
    </span>
  )
}
