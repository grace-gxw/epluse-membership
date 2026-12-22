import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'
import { Client } from 'pg'
import type { TestProject } from 'vitest/node'

declare module 'vitest' { export interface ProvidedContext { db: { host: string; port: number } } }

const freePort = () => new Promise<number>((ok) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => ok(port)) })
})
const root = new URL('../../supabase/', import.meta.url)

/** A throwaway Postgres 17 with every migration and the seed applied. */
export async function startDb(name = 'ee-pg-') {
  const dir = mkdtempSync(join(tmpdir(), name))
  const port = await freePort()
  const pg = new EmbeddedPostgres({ databaseDir: join(dir, 'data'), user: 'supabase_admin', password: 'postgres', port, persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'], postgresFlags: ['-c', 'timezone=UTC'], onLog: () => {}, onError: () => {} })
  await pg.initialise()
  await pg.start()
  // Windows keeps the files locked for a moment after the server exits.
  const stop = async () => { await pg.stop(); rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }) }
  const run = async (user: string, files: URL[], before = '') => {
    const c = new Client({ host: '127.0.0.1', port, user, password: 'postgres', database: 'postgres' })
    await c.connect()
    try {
      if (before) await c.query(before)
      for (const f of files) {
        try { await c.query(readFileSync(f, 'utf8')) } catch (e) { throw new Error(`${f.pathname}: ${(e as Error).message}`, { cause: e }) }
      }
    } finally { await c.end() }
  }
  try {
    await run('supabase_admin', [new URL('supabase-shim.sql', import.meta.url)])
    const migrations = readdirSync(new URL('migrations/', root)).filter((f) => f.endsWith('.sql')).sort().map((f) => new URL(`migrations/${f}`, root))
    // Older Supabase projects open every new table and function to the browser roles, newer ones open none.
    // The migrations must be right on both: DB_CLOSED=1 tests the newer behaviour.
    await run('postgres', [...migrations, new URL('seed.sql', root)], process.env.DB_CLOSED ? '' : `
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
      alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`)
  } catch (e) { await stop(); throw e }
  return { host: '127.0.0.1', port, stop }
}

export default async function setup(project: TestProject) {
  const { host, port, stop } = await startDb()
  project.provide('db', { host, port })
  return stop
}
