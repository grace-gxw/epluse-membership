// One domain, four addresses: the landing page, and in front of it app. (phone app), staff. (outlet staff) and office. (management).
// Without NEXT_PUBLIC_ROOT_DOMAIN everything stays on one address: /, /home, /staff and /office.
// The split is for order, not for safety: every page and action checks the account itself.

export type Site = 'web' | 'app' | 'staff' | 'office'
const START: Record<Site, string> = { web: '/', app: '/home', staff: '/staff', office: '/office' }

const siteOf = (host: string): Site => { const s = host.split('.')[0]; return s === 'app' || s === 'staff' || s === 'office' ? s : 'web' }
const ownerOf = (path: string): Site => (path === '/' ? 'web' : /^\/staff(\/|$)/.test(path) ? 'staff' : /^\/office(\/|$)/.test(path) ? 'office' : 'app')

/** The address of another part. Use a plain <a> for it: it may be another host. */
export function siteUrl(site: Site, path = START[site], domain = process.env.NEXT_PUBLIC_ROOT_DOMAIN): string {
  return domain ? `${domain.startsWith('localhost') ? 'http' : 'https'}://${site === 'web' ? '' : site + '.'}${domain}${path}` : path
}

/** Where a request belongs instead, or null when it is at the right place. Hosts outside the domain (previews) keep everything. */
export function moveTo(host: string, path: string, domain = process.env.NEXT_PUBLIC_ROOT_DOMAIN): string | null {
  const site = siteOf(host)
  if (site !== 'web' && path === '/') return START[site]
  if (path.startsWith('/api/') || /\.\w+$/.test(path)) return null
  const ours = !!domain && (host === domain || host.endsWith('.' + domain)), owner = ownerOf(path)
  return ours && owner !== site ? siteUrl(owner, path, domain) : null
}
