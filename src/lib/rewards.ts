import { dayText } from './dates'
import type { PointsEntry } from './member-data'
import { flatItems, type MenuData, type MenuItem } from './menu'
import { pickupNo } from './order-view'
import { tierFor } from './tiers'

export type Reward = MenuItem & { pts: number }

/** What points buy at this outlet today, cheapest first. */
export const rewardItems = (menu: MenuData): Reward[] => flatItems(menu).filter((i): i is Reward => i.pts !== null && i.available).sort((a, b) => a.pts - b.pts)

export function tierProgress(lifetime: number, tiers: [string, number][]): { share: number; text: string } {
  const { name, next } = tierFor(lifetime, tiers)
  if (!next) return { share: 1, text: 'This is the highest tier.' }
  const from = tiers.find(([n]) => n === name)![1], left = next.at - lifetime
  return { share: (lifetime - from) / (next.at - from), text: `${left} more ${left === 1 ? 'point' : 'points'} to ${next.name}` }
}

export function pointsText(e: PointsEntry): string {
  const order = e.orderRef ? pickupNo(e.orderRef) : ''
  switch (e.kind) {
    case 'welcome': return 'Welcome to E+E'
    case 'order_earn': return `Order ${order}`
    case 'receipt_earn': return `Receipt ${e.receiptNo}`
    case 'redeem_hold': return `Used in order ${order}`
    case 'redeem_release': return `Returned from order ${order}`
    case 'redeem_counter': return 'Used at the counter'
    case 'earn_reverse': return `Order ${order} was refunded`
    case 'birthday': return 'Birthday reward'
    default: return e.note || 'Points'
  }
}

export const expiryText = (at: string | null, points: number): string | null =>
  at ? `${points} ${points === 1 ? 'point expires' : 'points expire'} on ${dayText(at)}` : null
