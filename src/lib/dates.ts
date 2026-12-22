// Every date on screen is Jakarta time, wherever the phone or the server is.
const part = (locale: string, o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Jakarta', ...o })
  return (iso: string) => f.format(new Date(iso))
}
/** 23 Dec 2026 */
export const dayText = part('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
/** 14:05 */
export const clockText = part('en-GB', { hour: '2-digit', minute: '2-digit' })

// The back office is Indonesian.
/** 23 Des 2026 */
export const dayId = part('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
/** 23 Des */
export const shortDayId = part('id-ID', { day: 'numeric', month: 'short' })
/** Rabu, 23 Desember */
export const longDayId = part('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
/** 14.05 */
export const clockId = part('id-ID', { hour: '2-digit', minute: '2-digit' })
/** Desember 2026 */
export const monthId = part('id-ID', { month: 'long', year: 'numeric' })
