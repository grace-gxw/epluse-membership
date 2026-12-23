'use client'
import { useState } from 'react'
import { refundOrder } from '@/app/(office)/office/orders/actions'
import { clockId, dayId } from '@/lib/dates'
import type { ManagedOrder } from '@/lib/office-data'
import { phoneText, refundText } from '@/lib/office-text'
import { pickupNo } from '@/lib/order-view'
import { toast } from '@/lib/toast'
import { Confirm, useAct } from './ui'

export function RefundButton({ order }: { order: ManagedOrder }) {
  const [open, setOpen] = useState(false)
  const { act, busy, error, setError } = useAct()
  const no = pickupNo(order.ref)
  return (
    <>
      <button className="tx" aria-label={`Refund pesanan ${no}`} onClick={() => { setError(''); setOpen(true) }}>Refund</button>
      {open && (
        <Confirm title={`Tandai ${no} sudah refund?`} yes="Sudah refund" busy={busy} error={error} onClose={() => setOpen(false)} onYes={() => act(() => refundOrder(order.id), () => { setOpen(false); toast(`Pesanan ${no} ditandai sudah refund`) })}>
          <p>{refundText(order)}</p>
          <dl className="facts">
            <div><dt>Pesanan</dt><dd>{order.ref}, {dayId(order.createdAt)} {clockId(order.createdAt)}</dd></div>
            <div><dt>Pelanggan</dt><dd>{order.pickupName}, {phoneText(order.pickupPhone)}</dd></div>
            {order.payment === 'gateway' && order.total > 0 && order.midtransId && <div><dt>Order ID di dashboard Midtrans</dt><dd>{order.midtransId}</dd></div>}
          </dl>
        </Confirm>
      )}
    </>
  )
}
