import { siteUrl } from '@/lib/hosts'
import { AppButton } from './AppButton'
import { Logo } from './Header'

export function Footer() {
  return (
    <footer><div className="w">
      <div className="bye"><Logo /><h2>Same time tomorrow?</h2><AppButton laptop="Get the app" /></div>
      <div className="fl"><span>E+E Coffee Kitchen, Jakarta</span><nav aria-label="Footer"><a href="#menu">Menu</a><a href="#outlets">Outlets</a><a href="#club">The club</a><a href={siteUrl('app', '/privacy')}>Privacy</a></nav></div>
    </div></footer>
  )
}
