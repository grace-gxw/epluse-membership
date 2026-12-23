import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startDb } from '../db/global-setup'

// Loaded by scripts/demo.mjs: a throwaway database with sample data, behind a stand-in for Supabase.
// A demo that was closed the hard way leaves its folder behind. One that still runs must keep it: Windows would let us delete its files.
const running = (dir: string) => { try { return process.kill(Number(readFileSync(join(dir, 'data', 'postmaster.pid'), 'utf8').split('\n')[0]), 0) } catch { return false } }
for (const d of readdirSync(tmpdir()).filter((n) => n.startsWith('ee-demo-')).map((n) => join(tmpdir(), n))) if (!running(d)) try { rmSync(d, { recursive: true, force: true }) } catch {}
const db = await startDb('ee-demo-')
;(globalThis as unknown as { demoDb: unknown }).demoDb = { host: db.host, port: db.port }
let close = async () => {}
try {
  const { seed } = await import('./seed')
  await seed()
  close = await (await import('./server')).listen(Number(process.env.DEMO_API_PORT))
} catch (e) { await db.stop(); throw e }

export const stop = async () => { await close(); await db.stop() }
