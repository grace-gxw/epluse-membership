'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useBag } from '@/lib/bag'
import { bagCount, menuHref } from './nav'

const ICON = {
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  menu: <path d="M5 5h14M5 12h14M5 19h9" />,
  bag: <path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2" />,
  me: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 15-5 16 0" /></>,
}

export function TabBar({ member }: { member: boolean }) {
  const path = usePathname()
  const router = useRouter()
  const [bag] = useBag()
  const n = bagCount(bag.lines)
  const tab = (href: string, label: string, icon: keyof typeof ICON, on: boolean) => (
    <button key={label} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={() => router.push(href)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{ICON[icon]}</svg><em>{label}</em>
    </button>
  )
  return (
    <nav id="tb" aria-label="App">
      {tab('/', 'Home', 'home', path === '/')}
      {tab(menuHref(path, bag.outlet), 'Menu', 'menu', path.startsWith('/menu'))}
      <button className="a-sc" aria-current={path === '/card' ? 'page' : undefined} onClick={() => router.push('/card')} aria-label="My stamp card"><span className="a-qi" /><em>Card</em></button>
      {tab('/bag', 'Bag' + (n ? ' · ' + n : ''), 'bag', path === '/bag' || path === '/checkout')}
      {tab(member ? '/me' : '/join', 'Me', 'me', path.startsWith('/me') || path.startsWith('/join'))}
    </nav>
  )
}
