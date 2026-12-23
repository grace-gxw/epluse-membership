'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { cancelOrder } from '@/app/(site)/orders/actions'
import { Ask } from '@/components/site/Sheet'
import { errorMessage } from '@/lib/errors'
import { toast } from '@/lib/toast'
import { AgainButton } from './AgainButton'

/** Pay, cancel, or put the same things in the bag again. */
export function OrderActions({ orderRef, payUrl, canCancel, again }: { orderRef: string; payUrl: string | null; canCancel: boolean; again: boolean }) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const [pending, start] = useTransition()
  const cancel = () => start(async () => {
    const r = await cancelOrder(orderRef).catch(() => ({ ok: false as const, error: '' }))
    setAsking(false)
    if (!r.ok) toast(errorMessage(r.error), 5000)
    if (r.ok || r.error) router.refresh() // not when nothing came back: see LiveRefresh
  })
  if (!payUrl && !canCancel && !again) return null
  return (
    <div className="stack acts">
      {payUrl && <a className="btn" href={payUrl}>Pay now</a>}
      {again && <AgainButton orderRef={orderRef}>Order this again</AgainButton>}
      {canCancel && <button type="button" className="btn ln" onClick={() => setAsking(true)}>Cancel this order</button>}
      {asking && <Ask title="Cancel this order?" text="This cannot be undone." yes="Yes, cancel it" no="Keep it" busy={pending} onYes={cancel} onNo={() => setAsking(false)} />}
    </div>
  )
}
