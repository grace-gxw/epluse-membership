import { randomInt, randomUUID } from 'node:crypto'
import { Client, Pool, types } from 'pg'
import { afterAll, inject } from 'vitest'

types.setTypeParser(20, Number) // bigint counts
types.setTypeParser(1082, (s) => s) // dates stay 'YYYY-MM-DD'

// Every test file works in its own copy of the migrated and seeded database, so files can run at the same time.
// Only npm run laragon names a database: that one is used as it is.
const kept = inject('db').database, database = kept ?? 'test_' + randomUUID().replaceAll('-', '')
if (!kept) {
  const boss = new Client({ ...inject('db'), user: 'supabase_admin', password: 'postgres', database: 'template1' })
  await boss.connect()
  await boss.query(`create database ${database} template postgres`)
  await boss.end()
}

const base = { ...inject('db'), password: 'postgres', database, max: 6 }
const owner = new Pool({ ...base, user: 'postgres' })
const api = new Pool({ ...base, user: 'authenticator' })
for (const p of [owner, api]) p.on('error', () => {}) // a server that went away is told by the next query
afterAll(async () => { await owner.end(); await api.end() })

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
export type Who = { role: 'anon' | 'authenticated' | 'service_role'; uid?: string }
export const anon: Who = { role: 'anon' }
export const server: Who = { role: 'service_role' }
export const user = (uid: string): Who => ({ role: 'authenticated', uid })

/** As the database owner: test set-up only. */
export const sql = async (text: string, params: unknown[] = []): Promise<Row[]> => (await owner.query(text, params)).rows

/** One request the way the Data API runs it: its own transaction, role and JWT claims. */
export async function as(who: Who, text: string, params: unknown[] = []): Promise<Row[]> {
  const c = await api.connect()
  try {
    await c.query('begin')
    await c.query(`set local role ${who.role}`)
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: who.role, sub: who.uid })])
    const r = await c.query(text, params)
    await c.query('commit')
    return r.rows
  } catch (e) { await c.query('rollback'); throw e } finally { c.release() }
}

/** Calls a database function by argument name, like supabase.rpc(). */
export async function rpc(name: string, args: Row = {}, who: Who = server): Promise<Row[]> {
  const k = Object.keys(args)
  return as(who, `select * from public.${name}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')})`, k.map((n) => {
    const v = args[n]
    return v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v
  }))
}
export const one = async (name: string, args: Row = {}, who: Who = server) => (await rpc(name, args, who))[0]

/** The error code a call is refused with, or 'ok'. */
export const codeOf = (p: Promise<unknown>): Promise<string> => p.then(() => 'ok', (e: Error) => e.message)

export const phone = () => '+628' + randomInt(1e9, 1e10 - 1)
export async function newMember(o: { birthday?: string; points?: number } = {}) {
  const id = randomUUID(), tel = phone()
  await sql('insert into auth.users (id, phone) values ($1, $2)', [id, tel])
  const m = await one('ensure_member', { p_user: id, p_phone: tel, p_name: 'Test Member', p_email: null, p_birthday: o.birthday ?? null })
  if (o.points !== undefined) {
    await sql('delete from public.points_ledger where member_id = $1', [id])
    if (o.points) await sql("insert into public.points_ledger (member_id, kind, points, source_key) values ($1, 'adjust', $2, $3)", [id, o.points, randomUUID()])
  }
  return { id, phone: tel, code: m.code as string, who: user(id) }
}
export async function newStaff(role: 'admin' | 'staff', outlets: string[] = []) {
  const id = randomUUID()
  await sql('insert into auth.users (id, email) values ($1, $2)', [id, `${id}@test.local`])
  await sql('insert into public.staff (user_id, name, role) values ($1, $2, $3)', [id, 'Test Staff', role])
  for (const o of outlets) await sql('insert into public.staff_outlets (user_id, outlet_id) values ($1, $2)', [id, o])
  return { id, who: user(id) }
}
export const balance = async (id: string, at?: string) => (await rpc('member_balance', at ? { p_member: id, p_at: at } : { p_member: id }))[0]
