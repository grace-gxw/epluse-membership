import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(req: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { // file mode (see lib/file-data.ts): no session to refresh
    const p = req.nextUrl.pathname
    return p.startsWith('/staff') && p !== '/staff/login' ? NextResponse.redirect(new URL('/staff/login', req.url)) : NextResponse.next()
  }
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
  const p = req.nextUrl.pathname
  if (!user && p.startsWith('/staff') && p !== '/staff/login') {
    return NextResponse.redirect(new URL('/staff/login', req.url))
  }
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js)$).*)'],
}
