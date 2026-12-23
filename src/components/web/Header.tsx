import Image from 'next/image'
import { LOGO } from '@/content/brand'
import { AppButton } from './AppButton'

export const Logo = () => <Image src={LOGO} width={1000} height={357} alt="E+E Coffee Kitchen" unoptimized loading="eager" />

export function Header({ offers }: { offers: boolean }) {
  return (
    <header className="top"><div className="w">
      <a className="logo" href="#top"><Logo /></a>
      <nav aria-label="Main">{offers && <a href="#offers">Offers</a>}<a href="#menu">Menu</a><a href="#outlets">Outlets</a><a href="#club">The club</a></nav>
      <AppButton laptop="Get the app" />
    </div></header>
  )
}
