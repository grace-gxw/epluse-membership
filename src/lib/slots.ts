export type Hours = { openTime: string | null; closeTime: string | null; slotMinutes: number; leadMinutes: number }

const JAKARTA_MS = 7 * 3600_000
const DAY_MIN = 1440

const toMin = (t: string | null, fallback: number) => {
  if (!t) return fallback
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const pad = (n: number) => String(n).padStart(2, '0')

// Jakarta is fixed UTC+7, so shift the instant and read it with UTC getters.
function jakartaMinutes(now: Date) {
  const shifted = now.getTime() + JAKARTA_MS
  const dayStart = Math.floor(shifted / 86400_000) * 86400_000
  return { dayStart, min: (shifted - dayStart) / 60_000 }
}

/** `2026-12-23`: the day it is in Jakarta. */
export const jakartaDate = (now: Date): string => new Date(now.getTime() + JAKARTA_MS).toISOString().slice(0, 10)

export function isOpen(now: Date, h: Hours): boolean {
  const { min } = jakartaMinutes(now)
  return min >= toMin(h.openTime, 0) && min < toMin(h.closeTime, DAY_MIN)
}

export function pickupSlots(now: Date, h: Hours): { asap: boolean; slots: string[] } {
  if (!isOpen(now, h)) return { asap: false, slots: [] }
  const { dayStart, min } = jakartaMinutes(now)
  const open = toMin(h.openTime, 0)
  const last = toMin(h.closeTime, DAY_MIN) - h.slotMinutes
  const date = new Date(dayStart).toISOString().slice(0, 10)
  const slots: string[] = []
  for (let m = Math.max(Math.ceil((min + h.leadMinutes) / h.slotMinutes) * h.slotMinutes, open); m <= last && slots.length < 12; m += h.slotMinutes) {
    slots.push(`${date}T${pad(Math.floor(m / 60))}:${pad(m % 60)}:00+07:00`)
  }
  return { asap: true, slots }
}
