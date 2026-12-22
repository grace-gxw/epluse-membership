// Writes src/lib/supabase/database.ts from the migrations: npm run db:types
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { startDb } from '../tests/db/global-setup.ts'

const db = await startDb()
try {
  const url = `postgresql://supabase_admin:postgres@${db.host}:${db.port}/postgres`
  const out = execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'gen', 'types', '--lang', 'typescript', '--schema', 'public', '--remote', url], { encoding: 'utf8' })
  writeFileSync(new URL('../src/lib/supabase/database.ts', import.meta.url), out)
} finally { await db.stop() }
