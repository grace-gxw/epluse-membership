// Usage: node --env-file=.env.local scripts/create-admin.mjs <email> <name>
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const [email, name] = process.argv.slice(2)
if (!email || !name) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin.mjs <email> <name>')
  process.exit(1)
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const password = randomBytes(12).toString('base64url').slice(0, 16)
const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true })
if (error) throw error
const { error: e2 } = await sb.from('staff').insert({ user_id: data.user.id, name, email, role: 'admin', active: true })
if (e2) {
  await sb.auth.admin.deleteUser(data.user.id) // no half-made account: it would block this email
  throw e2
}
console.log(`Admin created: ${email}\nPassword (shown once): ${password}`)
