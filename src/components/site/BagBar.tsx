'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useBag } from '@/lib/bag'
import { bagCount } from './nav'
import type { OutletName } from './OutletSwitchModal'

export function BagBar({ outlets }: { outlets: OutletName[] }) {
  const path = usePathname()
  const router = useRouter()
  const [bag] = useBag()
  const n = bagCount(bag.lines)
  // It belongs where you choose things. On the account pages it only covers what you came to read.
  const show = n > 0 && !/^\/(bag|checkout|orders|card|join|privacy|me$|me\/profile)/.test(path)
  useEffect(() => {
    document.body.classList.toggle('has-bb', show)
    return () => document.body.classList.remove('has-bb')
  }, [show])
  const sub = bag.lines.reduce((s, l) => s + l.seenUnitPrice * l.qty, 0)
  const name = outlets.find((o) => o.id === bag.outlet)?.short_name ?? bag.outlet ?? ''
  return (
    <div id="bb" className={show ? 'on' : ''}>
      {show && (
        <button onClick={() => router.push('/bag')} aria-label="Open my bag">
          <span className="bb-n">{n}</span>
          <span className="bb-t"><b>My bag</b><small>{name} · Rp{Math.round(sub).toLocaleString('id-ID')}</small></span>
          <span className="bb-c">Checkout →</span>
        </button>
      )}
    </div>
  )
}
