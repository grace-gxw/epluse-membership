import type { PromoRow } from './promos'
import { rp } from './money'

// What a banner says when it is opened. Everything comes from the promo itself, so it stays right when management changes it.

type Deal = Pick<PromoRow, 'type' | 'value' | 'buy_qty' | 'get_qty' | 'product_ids'>

export function howText(p: Deal): string {
  switch (p.type) {
    case 'percent': return p.product_ids.length ? `${p.value}% off these items, taken off at checkout.` : `${p.value}% off your whole order, taken off at checkout.`
    case 'buy_x_get_y': return `Put ${(p.buy_qty ?? 0) + (p.get_qty ?? 0)} in your bag. ${p.get_qty === 1 ? 'The lowest priced one is' : `The ${p.get_qty} lowest priced ones are`} free.`
    case 'second_cup': return `Put two in your bag. The lower priced one is ${p.value === 50 ? 'half price' : `${p.value}% off`}.`
    case 'member_price': return `Members pay ${rp(p.value ?? 0)} less for each of these.`
  }
}

const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', ...o })
/** `23 December 2026 to 10 January 2027`, the year once when it is the same. */
export const periodText = (from: string, to: string): string => `${day(from, from.slice(0, 4) === to.slice(0, 4) ? {} : { year: 'numeric' })} to ${day(to, { year: 'numeric' })}`
/** Null once it runs. */
export const startsText = (from: string, today: string): string | null => (from > today ? `Starts ${day(from, {})}` : null)
