import { clockText } from './dates'
import { buildLine, type MenuItem, type Selection } from './menu'
import type { Order, OrderItem, OrderStatus } from './orders'
import type { BagLine } from './pricing'

// What the order screens say. No server code in here, so the client may use it too.

export const STATUS: Record<OrderStatus, string> = {
  awaiting_payment: 'Waiting for payment', received: 'Received', confirmed: 'Confirmed', preparing: 'Being made', ready: 'Ready', completed: 'Collected', cancelled: 'Cancelled', refunded: 'Refunded',
}
const STEPS: OrderStatus[] = ['received', 'confirmed', 'preparing', 'ready', 'completed']

export const isActive = (s: OrderStatus): boolean => s !== 'completed' && s !== 'cancelled' && s !== 'refunded'

/** The number the counter calls: the last part of EE-GMP-1222-014. */
export const pickupNo = (ref: string): string => ref.slice(ref.lastIndexOf('-') + 1)

export const pickupText = (o: Pick<Order, 'pickupAt' | 'service'>): string =>
  `${o.service === 'dine_in' ? 'Dine in' : 'Take away'} · ${o.pickupAt ? clockText(o.pickupAt) : 'as soon as it is ready'}`

export const itemsText = (items: { qty: number }[]): string => {
  const n = items.reduce((s, i) => s + i.qty, 0)
  return `${n} ${n === 1 ? 'item' : 'items'}`
}

export function statusNote(o: Pick<Order, 'status' | 'refundDue' | 'pointsUsed'> & { payUrl: string | null }): string {
  switch (o.status) {
    case 'awaiting_payment': return o.payUrl ? 'Finish the payment and the outlet gets your order.' : 'We are waiting for the payment. This page updates by itself.'
    case 'received': return 'We have it. The outlet confirms it shortly.'
    case 'confirmed': return 'Confirmed. It goes on the bar soon.'
    case 'preparing': return 'Being made right now.'
    case 'ready': return 'Ready. Come and get it.'
    case 'completed': return 'Collected. Enjoy it.'
    case 'cancelled': return 'This order was cancelled.' + (o.pointsUsed ? ' The points you used are back on your pass.' : '') + (o.refundDue ? ' You already paid, so the outlet will contact you about your money.' : '')
    case 'refunded': return 'Refunded. Points you earned with this order are taken back, points you used are returned.'
  }
}

export type Step = { status: OrderStatus; label: string; at: string | null; now: boolean }

/** The steps of an order: what happened with its time, then what is still to come. */
export function trail(status: OrderStatus, events: { status: OrderStatus; at: string }[]): Step[] {
  const at = (s: OrderStatus) => events.find((e) => e.status === s)?.at ?? null
  const stopped = status === 'cancelled' || status === 'refunded'
  const all: OrderStatus[] = stopped ? [...STEPS.filter(at), status] : status === 'awaiting_payment' ? [status, ...STEPS] : STEPS
  return all.map((s) => ({ status: s, label: STATUS[s], at: at(s), now: s === status }))
}

/** An old order as new bag lines, at today's prices. What cannot be ordered the same way any more is named instead. */
export function reorderLines(items: OrderItem[], menu: MenuItem[]): { lines: Omit<BagLine, 'key'>[]; missing: string[] } {
  const lines: Omit<BagLine, 'key'>[] = [], missing: string[] = []
  for (const i of items) {
    if (i.free) continue // bought with points: that is a new decision
    const m = menu.find((x) => x.id === i.productId)
    const sel: Selection = Object.fromEntries(i.options.map((o) => [o.group, o.choice]))
    const r = m?.available ? buildLine(m, sel, i.qty, i.note, { isMember: true }) : null
    if (r && !r.error && r.line.options.length === i.options.length) lines.push(r.line)
    else missing.push(i.name)
  }
  return { lines, missing }
}
