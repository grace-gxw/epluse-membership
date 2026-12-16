/** Where "Menu" leads: the outlet being browsed, else the bag's outlet, else the outlet chooser on the home page. */
export function menuHref(pathname: string, bagOutlet: string | null): string {
  const o = /^\/menu\/([^/]+)/.exec(pathname)?.[1] ?? bagOutlet
  return o ? `/menu/${o}` : '/#outlets'
}

export const bagCount = (lines: { qty: number }[]) => lines.reduce((n, l) => n + l.qty, 0)
