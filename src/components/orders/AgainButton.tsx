'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { reorder } from '@/app/(site)/orders/actions'
import { Ask } from '@/components/site/Sheet'
import { useBag, type Bag } from '@/lib/bag'
import { LAST_OUTLET, remember } from '@/lib/device'
import { errorMessage } from '@/lib/errors'
import { toast } from '@/lib/toast'

type Again = { outlet: string; lines: Omit<Bag['lines'][number], 'key'>[]; missing: string[] }

/** Puts an old order in the bag again, at today's prices, and goes to checkout. */
export function AgainButton({ orderRef, className = 'btn', children }: { orderRef: string; className?: string; children: React.ReactNode }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const [other, setOther] = useState<Again | null>(null) // waits for an answer: the bag holds another outlet's things
  const [pending, start] = useTransition()

  const fill = (r: Again) => {
    for (const line of r.lines) dispatch({ type: 'add', outlet: r.outlet, line })
    remember(LAST_OUTLET, r.outlet)
    if (r.missing.length) toast(`Not available the same way right now: ${r.missing.join(', ')}`, 5000)
    router.push('/checkout')
  }
  const go = () => start(async () => {
    const r = await reorder(orderRef).catch(() => ({ ok: false as const, error: '' }))
    if (!r.ok) toast(errorMessage(r.error), 4000)
    else if (!r.lines.length) toast('Nothing from this order is available right now.', 4000)
    else if (bag.lines.length > 0 && bag.outlet !== r.outlet) setOther(r)
    else fill(r)
  })
  return (
    <>
      <button type="button" className={className} disabled={pending} onClick={go}>{children}</button>
      {other && <Ask title="Switching spots?" text="Your bag has things from another outlet. Empty it and add this order instead?" yes="Empty it and add" no="Keep my bag"
        onYes={() => { dispatch({ type: 'clear' }); fill(other); setOther(null) }} onNo={() => setOther(null)} />}
    </>
  )
}
