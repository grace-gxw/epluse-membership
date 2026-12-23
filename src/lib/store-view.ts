import { isOpen, type Hours } from './slots'

// What the app says about an outlet: how long it takes and whether it is open.

/** Minutes until an order placed now is ready: the outlet's own time, and one more for every drink that waits. */
export const waitMinutes = (leadMinutes: number, queue: number | null): number => leadMinutes + (queue ?? 0)

export const clock = (t: string): string => t.slice(0, 5)

/** Null while it is open: then the waiting time is what matters. */
export function closedText(h: Hours, now: Date): string | null {
  if (isOpen(now, h)) return null
  return h.openTime ? `Closed now, opens at ${clock(h.openTime)}` : 'Closed now'
}

/** Null when nobody has filled in the hours. */
export const hoursText = (h: Pick<Hours, 'openTime' | 'closeTime'>): string | null =>
  h.openTime && h.closeTime ? `Open ${clock(h.openTime)} to ${clock(h.closeTime)}` : null
