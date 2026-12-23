import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startDb } from '../db/global-setup'
import { laragonDb } from './laragon'

// Loaded by scripts/demo.mjs: a database with sample data, behind a stand-in for Supabase. It is thrown away afterwards, or stays in Laragon.
// A demo that was closed the hard way leaves its folder behind. One that still runs must keep it: Windows would let us delete its files.
const running = (dir: string) => { try { return process.kill(Number(readFileSync(join(dir, 'data', 'postmaster.pid'), 'utf8').split('\n')[0]), 0) } catch { return false } }
for (const d of readdirSync(tmpdir()).filter((n) => n.startsWith('ee-demo-')).map((n) => join(tmpdir(), n))) if (!running(d)) try { rmSync(d, { recursive: true, force: true }) } catch {}
const db = process.env.LARAGON_PORT ? await laragonDb(Number(process.env.LARAGON_PORT)) : { ...await startDb('ee-demo-'), database: undefined, full: false, keep: async () => {} }
;(globalThis as unknown as { demoDb: unknown }).demoDb = { host: db.host, port: db.port, database: db.database }
let close = async () => {}
try {
  const { seed } = await import('./seed')
  if (!db.full) { await seed(); await db.keep() }
  close = await (await import('./server')).listen(Number(process.env.DEMO_API_PORT))
} catch (e) { await db.stop(); throw e }

export const stop = async () => { await close(); await db.stop() }
