import 'server-only'
import { cookies } from 'next/headers'
import { FAVOURITES, idList, LAST_OUTLET } from './device'
import type { OutletRow, ProductRow } from './file-data'
import { minutesLeft, stageOf } from './order-view'
import type { Order } from './orders'
import { loadQueue } from './site-data'
import type { Hours } from './slots'

export const hoursOf = (o: OutletRow): Hours => ({ openTime: o.open_time, closeTime: o.close_time, slotMinutes: o.slot_minutes, leadMinutes: o.lead_minutes })

/** The outlet this phone looked at last, if it still exists. */
export async function lastOutlet(outlets: OutletRow[]): Promise<OutletRow | null> {
  const id = (await cookies()).get(LAST_OUTLET)?.value
  return outlets.find((o) => o.id === id) ?? null
}

export async function favourites(outlets: OutletRow[]): Promise<string[]> {
  return idList((await cookies()).get(FAVOURITES)?.value, outlets.map((o) => o.id))
}

/** Minutes until this order is probably ready. Null when nobody can tell: it is already being made, it has a pickup time, or it takes longer than expected. */
export async function orderMinutes(o: Order, outlets: OutletRow[], products: ProductRow[]): Promise<number | null> {
  const outlet = outlets.find((x) => x.id === o.outlet.id)
  if (!outlet || o.pickupAt || stageOf(o.status) !== 0) return null
  const own = o.items.reduce((n, i) => n + (products.find((p) => p.id === i.productId)?.kind === 'drink' ? i.qty : 0), 0)
  return minutesLeft(o.createdAt, outlet.lead_minutes, Math.max(0, (await loadQueue(outlet.id) ?? 0) - own), new Date())
}
