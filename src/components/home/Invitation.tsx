/* eslint-disable @next/next/no-img-element */
import { LOGO } from '@/content/home'
import { Chapter } from './Chapter'
import { GoButton } from './GoButton'

const i = (n: number) => ({ '--i': n }) as React.CSSProperties

export function Invitation({ photo, welcomePoints, member }: { photo: string | null; welcomePoints: number; member: boolean }) {
  return (
    <section className="g-end"><div className="e-w">
      <Chapter n="07" title="Your invitation" />
      <div className="g-eg">
        <h2 className="g-eh" aria-label="Same time tomorrow?"><span className="m-ln"><span style={i(0)}>Same time</span></span><span className="m-ln"><span style={i(1)}><i>tomorrow?</i></span></span></h2>
        {photo && <div className="g-ep m-clip"><img loading="lazy" decoding="async" src={photo} alt="Latte art, hot, at E+E" width={900} height={1541} /></div>}
        <div className="g-ea m-up" style={{ '--d': 2 } as React.CSSProperties}>
          <span className="g-lg"><img src={LOGO} alt="E+E coffee kitchen" /></span>
          <p>{member ? 'Good to have you back. Your pass is ready when you are.' : `Get in, get ${welcomePoints} pts of E+E credit, and let the good days stack up.`}</p>
          <div className="e-ct">
            <GoButton className="btn" href={member ? '/me' : '/join'}>{member ? 'Open my pass' : 'Get in'} <span className="ar">→</span></GoButton>
            <a className="e-l" href="#outlets">Find your E+E</a>
          </div>
        </div>
      </div>
    </div></section>
  )
}
