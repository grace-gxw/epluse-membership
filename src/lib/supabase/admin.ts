import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { Db } from './db'

// shortcut: placeholders keep imports working in file mode; any admin call needs real env
export const supabaseAdmin = createClient<Db>(process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321', process.env.SUPABASE_SECRET_KEY || 'placeholder', {
  auth: { persistSession: false, autoRefreshToken: false },
})
