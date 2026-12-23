import { clockText } from './dates'
import { buildLine, type MenuItem, type Selection } from './menu'
import type { Order, OrderItem, OrderStatus } from './orders'
import type { BagLine } from './pricing'

// What the order screens say. No server code in here, so the client may use it too.

export const STATUS: Record<OrderStatus, string> = {
  awaiting_payment: 'Waiting for payment', received: 'Ordered', confirmed: 'Ordered', preparing: 'Preparing', ready: 'Ready to collect', completed: 'Collected', cancelled: 'Cancelled', refunded: 'Refunded',
}
export const STAGES = ['Ordered', 'Preparing', 'Ready', 'Collected']
/** Which of the four stages an order is in. None before it is paid and after it is stopped. */
export function stageOf(s: OrderStatus): number | null {
  const n = s === 'received' || s === 'confirmed' ? 0 : ['preparing', 'ready', 'completed'].indexOf(s) + 1
  return n || s === 'received' || s === 'confirmed' ? n : null
}

export const isActive = (s: OrderStatus): boolean => s !== 'completed' && s !== 'cancelled' && s !== 'refunded'

/** The number the counter calls: the last part of EE-GMP-1222-014. */
export const pickupNo = (ref: string): string => ref.slice(ref.lastIndexOf('-') + 1)

export const pickupText = (o: Pick<Order, 'pickupAt' | 'service'>): string =>
  `${o.service === 'dine_in' ? 'Dine in' : 'Take away'} · ${o.pickupAt ? clockText(o.pickupAt) : 'as soon as it is ready'}`

export const itemsText = (items: { qty: number }[]): string => {
  const n = items.reduce((s, i) => s + i.qty, 0)
  return `${n} ${n === 1 ? 'item' : 'items'}`
}

/** Minutes an order made at `createdAt` still needs: the outlet's time and the drinks before it, less the time that has passed. Null when that is used up: then nobody knows. */
export function minutesLeft(createdAt: string, leadMinutes: number, ahead: number, now: Date): number | null {
  const left = leadMinutes + ahead - Math.floor((now.getTime() - Date.parse(createdAt)) / 60_000)
  return left >= 2 ? left : null
}

export function statusNote(o: Pick<Order, 'status' | 'refundDue' | 'pointsUsed' | 'pointsEarned' | 'pickupAt'> & { payUrl: string | null }, left: number | null = null): string {
  const when = o.pickupAt ? ` Pickup at ${clockText(o.pickupAt)}.` : left ? ` About ${left} minutes.` : ''
  switch (o.status) {
    case 'awaiting_payment': return o.payUrl ? 'Finish the payment and the outlet gets your order.' : 'We are waiting for the payment. This page updates by itself.'
    case 'received': case 'confirmed': return 'We have your order.' + when
    case 'preparing': return 'Being made now.' + (o.pickupAt ? when : '')
    case 'ready': return 'Ready. Show this number at the counter.'
    case 'completed': return o.pointsEarned ? `Enjoy. You earned ${o.pointsEarned} ${o.pointsEarned === 1 ? 'point' : 'points'}.` : 'Enjoy your order.'
    case 'cancelled': return 'This order was cancelled.' + (o.pointsUsed ? ' The points you used are back in your balance.' : '') + (o.refundDue ? ' Refund in progress. The outlet will contact you.' : '')
    case 'refunded': return 'Refunded. Points you earned with this order are taken back, points you used are returned.'
  }
}

/** What this member orders most, the newest first when it is equal. `orders` are newest first. */
export function usualIds(orders: Pick<Order, 'status' | 'items'>[]): number[] {
  const n = new Map<number, number>()
  for (const o of orders) if (o.status === 'completed') for (const i of o.items) n.set(i.productId, (n.get(i.productId) ?? 0) + i.qty)
  return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}

/** The two lines of the strip on Home while an order is on its way. */
export function liveText(o: Pick<Order, 'ref' | 'status' | 'outlet' | 'pickupAt'>, left: number | null): { title: string; text: string } {
  const [state, more] = o.status === 'awaiting_payment' ? ['waiting for payment', 'open it to pay']
    : o.status === 'ready' ? ['ready to collect', 'show this number']
    : [o.status === 'preparing' ? 'being made' : 'we have it', o.pickupAt ? `pickup at ${clockText(o.pickupAt)}` : left ? `about ${left} minutes` : '']
  return { title: `No. ${pickupNo(o.ref)}, ${state}`, text: o.outlet.name + (more && `, ${more}`) }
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

/** `2 Coffee Aren Latte + French Fries` */
export const orderNames = (items: Pick<OrderItem, 'name' | 'qty'>[]): string => items.map((i) => (i.qty > 1 ? i.qty + ' ' : '') + i.name).join(' + ')
