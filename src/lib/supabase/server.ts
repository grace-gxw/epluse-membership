import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Db } from './db'

export async function supabaseServer() {
  const store = await cookies()
  return createServerClient<Db>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Server Components cannot set cookies; proxy.ts refreshes the session.
        }
      },
    },
  })
}
