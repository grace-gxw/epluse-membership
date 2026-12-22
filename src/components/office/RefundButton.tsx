'use client'
import { useState } from 'react'
import { setStatus } from '@/app/(staff)/staff/orders/actions'
import { refundText } from '@/lib/office-text'
import { pickupNo } from '@/lib/order-view'
import type { Order } from '@/lib/orders'
import { toast } from '@/lib/toast'
import { Confirm, useAct } from './ui'

export function RefundButton({ order }: { order: Order }) {
  const [open, setOpen] = useState(false)
  const { act, busy, error, setError } = useAct()
  const no = pickupNo(order.ref)
  return (
    <>
      <button className="tx" aria-label={`Refund pesanan ${no}`} onClick={() => { setError(''); setOpen(true) }}>Refund</button>
      {open && (
        <Confirm title={`Tandai ${no} sudah refund?`} yes="Sudah refund" busy={busy} error={error} onClose={() => setOpen(false)} onYes={() => act(() => setStatus(order.id, 'refunded'), () => { setOpen(false); toast(`Pesanan ${no} ditandai sudah refund`) })}>
          <p>{refundText(order)}</p>
        </Confirm>
      )}
    </>
  )
}
