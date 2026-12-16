'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useBag } from '@/lib/bag'
import { bagCount, menuHref } from './nav'

type Props = { member: { firstName: string } | null }

export function Header({ member }: Props) {
  const path = usePathname()
  const router = useRouter()
  const [bag] = useBag()
  const [open, setOpen] = useState(false)
  const hd = useRef<HTMLElement>(null)
  const nv = useRef<HTMLDivElement>(null)
  const nvu = useRef<HTMLElement>(null)
  const n = bagCount(bag.lines)
  const menu = menuHref(path, bag.outlet)
  const links: [string, string, boolean][] = [
    ['Menu', menu, path.startsWith('/menu')],
    ['Outlets', '/#outlets', false],
    ...(member
      ? ([['Orders', '/orders', path.startsWith('/orders')], ['Perks', '/me/perks', path.startsWith('/me/perks')], ['My pass', '/me', path === '/me']] as [string, string, boolean][])
      : ([['Get in', '/join', path.startsWith('/join')]] as [string, string, boolean][])),
  ]
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [open])

  // Header states from the prototype: `sc` once scrolled, `hd` hidden while scrolling down, `hd-g` transparent over the guest hero.
  useEffect(() => {
    const h = hd.current
    if (!h) return
    let last = 0
    const on = () => {
      const y = scrollY
      h.classList.toggle('sc', y > 30)
      h.classList.toggle('hd', y > last && y > 400 && !document.getElementById('mm')?.classList.contains('o'))
      h.classList.toggle('hd-g', path === '/' && !member && y < innerHeight * 0.6)
      last = y
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [path, member])

  // One underline slides between nav items.
  useEffect(() => {
    const el = nv.current, u = nvu.current
    if (!el || !u) return
    const put = (a: Element | null) => {
      if (!(a instanceof HTMLElement)) { u.style.opacity = '0'; return }
      u.style.opacity = '1'; u.style.width = a.offsetWidth + 'px'; u.style.transform = `translateX(${a.offsetLeft}px)`
    }
    const cur = () => el.querySelector('a.on:not(.bag)')
    put(cur())
    const over = (e: MouseEvent) => { const a = (e.target as Element).closest('a:not(.bag)'); if (a) put(a) }
    const leave = () => put(cur())
    el.addEventListener('mouseover', over); el.addEventListener('mouseleave', leave)
    addEventListener('resize', leave)
    return () => { el.removeEventListener('mouseover', over); el.removeEventListener('mouseleave', leave); removeEventListener('resize', leave) }
  }, [path, member])

  return (
    <>
      <header id="hd" ref={hd}>
        <div className="wrap in">
          <Link href="/" className="lw-hd" aria-label="E+E home"><i className="lw " aria-hidden="true" /></Link>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lg" onClick={() => router.push('/')} src="/assets/img/14e41f502d2f.png" alt="E+E coffee kitchen" />
          <div className="nv" ref={nv}>
            {links.map(([label, href, on]) => <Link key={label} href={href} className={on ? 'on' : ''}>{label}</Link>)}
            {member && <Link href="/me/profile" className={path.startsWith('/me/profile') ? 'on' : ''}>{member.firstName}</Link>}
            <Link href="/bag" className="bag">Bag · {n}</Link>
            <i className="nvu" ref={nvu} style={{ opacity: 0 }} />
          </div>
          <button className="bg" aria-label="Menu" aria-expanded={open} aria-controls="mm" onClick={() => setOpen((o) => !o)}><i /><i /></button>
        </div>
      </header>
      <div id="mm" className={open ? 'o' : ''} inert={!open}>
        {links.map(([label, href]) => <Link key={label} href={href} onClick={close}>{label}</Link>)}
        <Link href="/bag" onClick={close}>Bag ({n})</Link>
        {member && <Link href="/me/profile" onClick={close}>Profile</Link>}
      </div>
    </>
  )
}
