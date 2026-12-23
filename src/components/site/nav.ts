export const bagCount = (lines: { qty: number }[]) => lines.reduce((n, l) => n + l.qty, 0)

/** The tabs stand on the four start screens. Every other screen has a back arrow. */
export const hasTabs = (path: string): boolean => /^\/(home|menu(\/[^/]+)?|orders|me)$/.test(path)

/** Where "Menu" leads: the outlet on screen, else the last one this phone looked at, else the bag's. Without any, /menu itself decides. */
export const menuHref = (path: string, last: string | null, bagOutlet: string | null): string => {
  const o = /^\/menu\/([^/]+)/.exec(path)?.[1] ?? last ?? bagOutlet
  return o ? `/menu/${o}` : '/menu'
}

/** The store list, and what to do there: come back to `next`, or open `item` at the store that is picked. */
export const storesHref = (o: { next?: string; item?: number } = {}): string => {
  const q = new URLSearchParams()
  if (o.next) q.set('next', o.next)
  if (o.item) q.set('item', String(o.item))
  return '/stores' + (q.size ? '?' + q : '')
}
export const joinHref = (next: string): string => `/join?next=${encodeURIComponent(next)}`
