'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { cancelOrder, reorder } from '@/app/(site)/orders/actions'
import { useBag } from '@/lib/bag'
import { errorMessage } from '@/lib/errors'

/** Pay, cancel, or put the same things in the bag again. */
export function OrderActions({ orderRef, payUrl, canCancel, again }: { orderRef: string; payUrl: string | null; canCancel: boolean; again: boolean }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const [asking, setAsking] = useState(false)
  const [message, setMessage] = useState('')
  const [pending, start] = useTransition()

  const cancel = () => start(async () => {
    const r = await cancelOrder(orderRef).catch(() => ({ ok: false as const, error: '' }))
    setAsking(false)
    setMessage(r.ok ? '' : errorMessage(r.error))
    router.refresh()
  })

  const orderAgain = () => start(async () => {
    const r = await reorder(orderRef).catch(() => ({ ok: false as const, error: '' }))
    if (!r.ok) { setMessage(errorMessage(r.error)); return }
    if (!r.lines.length) { setMessage('Nothing from this order is available right now.'); return }
    const other = bag.lines.length > 0 && bag.outlet !== r.outlet
    // With another outlet's things in the bag, the layout asks what to do. One line is enough to make it ask.
    for (const line of other ? r.lines.slice(0, 1) : r.lines) dispatch({ type: 'add', outlet: r.outlet, line })
    if (other) return
    if (r.missing.length) setMessage(`In your bag, except: ${r.missing.join(', ')}. Not available the same way right now.`)
    else router.push('/bag')
  })

  return (
    <div className="ac-act">
      {payUrl && <a className="btn" href={payUrl}>Pay now <span className="ar">→</span></a>}
      {again && <button className="btn" disabled={pending} onClick={orderAgain}>Order again <span className="ar">→</span></button>}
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
