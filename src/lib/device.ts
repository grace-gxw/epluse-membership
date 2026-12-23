// Two small things the phone remembers. Cookies, so the server can show the right outlet at once; when they are blocked the app only forgets them.

export const LAST_OUTLET = 'ee_outlet'
export const FAVOURITES = 'ee_fav'

export function remember(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`
}

export function recall(name: string): string | null {
  const c = document.cookie.split('; ').find((x) => x.startsWith(name + '='))
  return c ? decodeURIComponent(c.slice(name.length + 1)) : null
}

/** `gmp.tri` as a list, only what exists. */
export const idList = (v: string | null | undefined, known: string[]): string[] => (v ?? '').split('.').filter((id) => known.includes(id))
