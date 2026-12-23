import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { moveTo } from '@/lib/hosts'

export async function proxy(req: NextRequest) {
  const p = req.nextUrl.pathname, host = req.headers.get('host') ?? req.nextUrl.host
  const go = (to: string) => NextResponse.redirect(new URL(to, `${req.nextUrl.protocol}//${host}`))
  const elsewhere = moveTo(host, p)
  if (elsewhere) return go(elsewhere + req.nextUrl.search)
  if (p === '/') return NextResponse.next() // the landing page has no accounts
  const area = /^\/(staff|office)(?=\/|$)/.exec(p)?.[0], login = area && p !== area + '/login' ? area + '/login' : null
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return login ? go(login) : NextResponse.next() // file mode (see lib/file-data.ts): no session to refresh
  let res = NextResponse.next({ request: req })
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => req.cookies.set(name, value))
        res = NextResponse.next({ request: req })
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
      },
    },
  })
  const { data: { user } } = await sb.auth.getUser()
  if (!user && login) return go(login)
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js)$).*)'],
}
