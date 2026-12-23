'use client'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { useBag } from '@/lib/bag'
import { LAST_OUTLET, recall } from '@/lib/device'
import { hasTabs, menuHref } from './nav'
import { Icon } from './ui'

/** The tab that was just tapped pulses until its screen is there. */
function Label({ n, children }: { n: 'home' | 'cup' | 'order' | 'me'; children: string }) {
  const { pending } = useLinkStatus()
  return <span className={pending ? 'wt' : ''}><Icon n={n} />{children}</span>
}

const noop = () => () => {}

export function TabBar() {
  const path = usePathname()
  const [bag] = useBag()
  const last = useSyncExternalStore(noop, () => recall(LAST_OUTLET), () => null)
  if (!hasTabs(path)) return null
  const tab = (href: string, n: 'home' | 'cup' | 'order' | 'me', label: string, on: boolean) => (
    <Link href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Label n={n}>{label}</Label></Link>
  )
  return (
    <nav id="tabs" aria-label="App">
      {tab('/home', 'home', 'Home', path === '/home')}
      {tab(menuHref(path, last, bag.outlet), 'cup', 'Menu', path.startsWith('/menu'))}
      {tab('/orders', 'order', 'Orders', path === '/orders')}
      {tab('/me', 'me', 'Me', path === '/me')}
    </nav>
  )
}
