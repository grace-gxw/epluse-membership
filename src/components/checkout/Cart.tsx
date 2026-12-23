'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { bagCount } from '@/components/site/nav'
import { Icon } from '@/components/site/ui'
import { headsUp } from '@/lib/checkout'
import { rp } from '@/lib/money'
import { toast } from '@/lib/toast'
import { BagSheet } from './BagSheet'
import { useBagData } from './useBagData'

/** The bag on the menu: a bar with what is due. It opens the bag, or goes straight to checkout. */
export function Cart() {
  const d = useBagData()
  const [open, setOpen] = useState(false)
  const n = bagCount(d.bag.lines), news = headsUp(d.notes)
  useEffect(() => { if (news) toast(news, 6000) }, [news])
  if (!d.hydrated || !n) return null
  return (
    <>
      <div className="cart">
        <button type="button" aria-haspopup="dialog" aria-label={`Your bag, ${n} ${n === 1 ? 'item' : 'items'}, ${rp(d.totals.total)}`} onClick={() => setOpen(true)}>
          <Icon n="bag" /><span className="n">{n}</span><span className="due"><b>{rp(d.totals.total)}</b>{d.totals.promo && <s>{rp(d.totals.subtotal)}</s>}</span>
        </button>
        <Link href="/checkout">Check out</Link>
      </div>
      {open && <BagSheet d={d} onClose={() => { setOpen(false); d.clearChanges() }} foot={d.stuck ? <button type="button" className="btn" disabled>Change what is not available first</button> : <Link className="btn" href="/checkout">Check out</Link>} />}
    </>
  )
}
