/* eslint-disable @next/next/no-img-element */
import { LOGO, STAMP_CUPS, STAMP_CUPS_WIDTH } from '@/content/home'
import { GoButton } from './GoButton'

/** The E+E stamp card: ten cups. Guests see them all filled ("this one's on us"); a member sees their own count. */
export function StampTeaser({ goal, stamps }: { goal: number; stamps: number | null }) {
  const member = stamps !== null
  const cur = member ? Math.min(goal, stamps) : goal
  return (
    <div className="e74 s80">
      <section className={`s74 rv2${member ? ' mem' : ''}`} id="stamp"><div className="s74-w">
        <div className="s74-top"><span className="s74-m">{member ? `Your card · ${cur} / ${goal}` : 'The E+E card'}</span><img className="s74-logo" src={LOGO} alt="E+E Coffee & Kitchen" /></div>
        <div className="s74-cw">
          {!member && (
            <span className="an74"><em>this one’s on us</em>
              <svg className="ar74" viewBox="0 0 120 70" aria-hidden="true"><path d="M4 8c22 2 48 6 70 22s28 24 36 34" /><path d="M96 52l14 12-4-18" /></svg>
            </span>
          )}
          <div className="s74-cups" aria-label={member ? `${cur} of ${goal} stamps` : 'Ten cups, one stamp each'}>
            {STAMP_CUPS.map((c, i) => (
              <span key={i} className={`lc-cup${i < cur ? ' on' : ''}`} style={{ width: `${((c.w / STAMP_CUPS_WIDTH) * 100).toFixed(2)}%` }}>
                <img src={i < cur ? c.on : c.src} alt="" style={{ width: '100%' }} /><b>{i + 1}</b>
              </span>
            ))}
          </div>
        </div>
        <div className="s74-ft">
          <div className="s74-l"><span className="s74-lw" aria-hidden="true"><i className="lw " aria-hidden="true" /></span><p className="s74-line">Beli {goal} gelas, gratis 1 gelas.</p></div>
          <div className="s74-ct"><GoButton className="e2-b" href={member ? '/card' : '/join'}>{member ? 'Show my card' : 'Get your card'} <span>→</span></GoButton></div>
        </div>
      </div></section>
    </div>
  )
}
