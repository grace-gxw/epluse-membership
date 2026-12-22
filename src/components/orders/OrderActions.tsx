'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { cancelOrder, reorder } from '@/app/(site)/orders/actions'
import { useBag, type Bag } from '@/lib/bag'
import { errorMessage } from '@/lib/errors'

type Again = { outlet: string; lines: Omit<Bag['lines'][number], 'key'>[]; missing: string[] }

/** Pay, cancel, or put the same things in the bag again. */
export function OrderActions({ orderRef, payUrl, canCancel, again }: { orderRef: string; payUrl: string | null; canCancel: boolean; again: boolean }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const [asking, setAsking] = useState(false)
  const [other, setOther] = useState<Again | null>(null) // waits for an answer: the bag holds another outlet's things
  const [message, setMessage] = useState('')
  const [pending, start] = useTransition()

  const cancel = () => start(async () => {
    const r = await cancelOrder(orderRef).catch(() => ({ ok: false as const, error: '' }))
    setAsking(false)
    setMessage(r.ok ? '' : errorMessage(r.error))
    if (r.ok || r.error) router.refresh() // not when nothing came back: see LiveRefresh
  })

  const orderAgain = () => start(async () => {
    const r = await reorder(orderRef).catch(() => ({ ok: false as const, error: '' }))
    if (!r.ok) { setMessage(errorMessage(r.error)); return }
    if (!r.lines.length) { setMessage('Nothing from this order is available right now.'); return }
    setMessage('')
    if (bag.lines.length > 0 && bag.outlet !== r.outlet) setOther(r); else fill(r)
  })
  function fill(r: Again) {
    for (const line of r.lines) dispatch({ type: 'add', outlet: r.outlet, line })
    setOther(null)
    if (r.missing.length) setMessage(`In your bag, except: ${r.missing.join(', ')}. Not available the same way right now.`)
    else router.push('/bag')
  }

  return (
    <div className="ac-act">
      {payUrl && <a className="btn" href={payUrl}>Pay now <span className="ar">→</span></a>}
      {again && !other && <button className="btn" disabled={pending} onClick={orderAgain}>Order again <span className="ar">→</span></button>}
      {other && (
        <div className="ac-ask" role="group" aria-label="Replace what is in your bag?">
          <p>Your bag has things from another outlet. Clear it and add this order instead?</p>
          <button className="btn" onClick={() => { dispatch({ type: 'clear' }); fill(other) }}>Clear and add</button>
          <button className="btn al" onClick={() => setOther(null)}>Keep my bag</button>
        </div>
      )}
      {canCancel && !asking && <button className="btn al" onClick={() => setAsking(true)}>Cancel this order</button>}
      {canCancel && asking && (
        <div className="ac-ask" role="group" aria-label="Cancel this order?">
          <p>Cancel this order? This cannot be undone.</p>
          <button className="btn" disabled={pending} onClick={cancel}>Yes, cancel it</button>
          <button className="btn al" disabled={pending} onClick={() => setAsking(false)}>Keep it</button>
        </div>
      )}
      <p className="ac-msg" role="status">{message}</p>
    </div>
  )
}
