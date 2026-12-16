import Link from 'next/link'

export function Footer() {
  return (
    <footer>
      <div className="wrap fg">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="" src="/assets/img/14e41f502d2f.png" alt="E+E coffee kitchen" />
          <p className="mut" style={{ maxWidth: 320, marginTop: 20 }}>Coffee and kitchen. One pass for every E+E.</p>
        </div>
        <div>
          <div className="lb">Explore</div>
          <p>
            <Link href="/#outlets">Menu</Link><br /><Link href="/#outlets">Outlets</Link><br />
            <Link href="/me">Membership</Link><br /><Link href="/card">Stamp card</Link>
          </p>
        </div>
        <div>
          <div className="lb">The club</div>
          <p className="mut"><Link href="/privacy">Privacy</Link> · <Link href="/staff/login">Staff</Link></p>
        </div>
      </div>
      <div className="wrap"><div className="e-fl"><span>E+E Coffee Kitchen · The E+E Club</span><span>Gajah Mada Plaza · Trisakti</span></div></div>
      <div className="wrap lw-sig">
        <div className="lw-sig-m"><i className="lw " aria-hidden="true" /></div>
        <p>Good days start here.<span>E+E Coffee Kitchen · Gajah Mada Plaza · Trisakti</span></p>
      </div>
    </footer>
  )
}
