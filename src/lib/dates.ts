// Every date on screen is Jakarta time, wherever the phone or the server is.
const part = (locale: string, o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Jakarta', ...o })
  return (iso: string) => f.format(new Date(iso))
}
/** 23 Dec 2026 */
export const dayText = part('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
/** 14:05 */
export const clockText = part('en-GB', { hour: '2-digit', minute: '2-digit' })
