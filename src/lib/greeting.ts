const JAKARTA_MS = 7 * 3600_000

/** Member bar greeting by the hour in Jakarta (fixed UTC+7), whatever the server's time zone. */
export function greeting(now: Date): 'Morning' | 'Afternoon' | 'Hey' | 'Evening' {
  const h = new Date(now.getTime() + JAKARTA_MS).getUTCHours()
  return h < 11 ? 'Morning' : h < 15 ? 'Afternoon' : h < 19 ? 'Hey' : 'Evening'
}
