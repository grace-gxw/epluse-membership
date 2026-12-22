import { createClient } from '@supabase/supabase-js'
import type { Db } from '@/lib/supabase/db'
import { as, server, sql, type Who } from './helpers'

// A stand-in for PostgREST, Supabase's Data API, which cannot run on this machine. It turns the requests of the real supabase-js client
// into SQL on the real database, in the caller's role. It knows only what our code uses and throws on anything else.

const id = (s: string) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error('api: name ' + s); return `"${s}"` }
type Col = { name: string; alias?: string; hint?: string; embed?: Col[] }

function parseSelect(s: string): Col[] {
  let i = 0
  const list = (): Col[] => {
    const out: Col[] = []
    for (;;) {
      const [, alias, name, hint] = /^\s*(?:(\w+):)?(\w+|\*)(?:!(\w+))?/.exec(s.slice(i)) ?? (() => { throw new Error('api: select ' + s) })()
      i += /^\s*(?:(\w+):)?(\w+|\*)(?:!(\w+))?/.exec(s.slice(i))![0].length
      const c: Col = { name, alias, hint }
      if (s[i] === '(') { i++; c.embed = list(); if (s[i++] !== ')') throw new Error('api: select ' + s) }
      out.push(c)
      if (s[i] !== ',') return out
      i++
    }
  }
  const r = list()
  if (i !== s.length) throw new Error('api: select ' + s)
  return r
}

type Fk = { conname: string; one: boolean; cols: string[]; refs: string[] }
let fks: Promise<(Fk & { a: string; b: string })[]> | undefined
const relations = () => (fks ??= sql(`select c.conname, a.relname as a, b.relname as b,
  (select array_agg(t.attname::text order by k.o) from unnest(c.conkey) with ordinality k(n, o) join pg_attribute t on t.attrelid = c.conrelid and t.attnum = k.n) as cols,
  (select array_agg(t.attname::text order by k.o) from unnest(c.confkey) with ordinality k(n, o) join pg_attribute t on t.attrelid = c.confrelid and t.attnum = k.n) as refs
  from pg_constraint c join pg_class a on a.oid = c.conrelid join pg_class b on b.oid = c.confrelid
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace and a.relnamespace = b.relnamespace`) as Promise<(Fk & { a: string; b: string })[]>)

async function columns(table: string, cols: Col[]): Promise<string> {
  const out: string[] = []
  for (const c of cols) {
    if (!c.embed) { out.push(c.name === '*' ? `${id(table)}.*` : `${id(table)}.${id(c.name)}${c.alias ? ' as ' + id(c.alias) : ''}`); continue }
    const found = (await relations()).flatMap((r) => (c.hint && r.conname !== c.hint && r.cols[0] !== c.hint ? [] :
      [...(r.a === table && r.b === c.name ? [{ ...r, one: true }] : []), ...(r.b === table && r.a === c.name ? [{ ...r, one: false }] : [])]))
    if (found.length !== 1) throw new Error(`api: ${found.length} relationships between ${table} and ${c.name}`)
    const [r] = found, inner = await columns(c.name, c.embed)
    const on = r.cols.map((k, n) => (r.one ? `${id(c.name)}.${id(r.refs[n])} = ${id(table)}.${id(k)}` : `${id(c.name)}.${id(k)} = ${id(table)}.${id(r.refs[n])}`)).join(' and ')
    const q = `select ${inner} from public.${id(c.name)} where ${on}`
    // A one-to-one reference (unique foreign key) would be an object in PostgREST; payments.order_id is the only one we have.
    const single = r.one || (r.a === 'payments' && r.b === 'orders')
    out.push(`(select ${single ? 'row_to_json(e)' : "coalesce(json_agg(e), '[]')"} from (${q}) e) as ${id(c.alias ?? c.name)}`)
  }
  return out.join(', ')
}

const OPS: Record<string, string> = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' }
function filter(table: string, col: string, expr: string, params: unknown[]): string {
  const c = `${id(table)}.${id(col)}`, [, op, v] = /^(\w+)\.([\s\S]*)$/.exec(expr) ?? []
  const p = (x: unknown) => '$' + params.push(x)
  if (op === 'is' && ['null', 'true', 'false'].includes(v)) return `${c} is ${v}`
  if (op === 'not' && v === 'is.null') return `${c} is not null`
  if (op === 'in') {
    const vs = v.slice(1, -1).match(/"(?:[^"\\]|\\.)*"|[^,]+/g) ?? []
    return vs.length ? `${c} in (${vs.map((x) => p(x.startsWith('"') ? JSON.parse(x) : x)).join(', ')})` : 'false'
  }
  if (!OPS[op]) throw new Error('api: filter ' + expr)
  return `${c} ${OPS[op]} ${p(op.endsWith('like') ? v.replaceAll('*', '%') : v)}`
}

const SKIP = new Set(['select', 'order', 'limit', 'offset', 'or', 'columns'])
function where(table: string, q: URLSearchParams, params: unknown[]): string {
  const all = [...q].filter(([k]) => !SKIP.has(k)).map(([k, v]) => filter(table, k, v, params))
  for (const v of q.getAll('or')) all.push(`(${v.slice(1, -1).split(/,(?=\w+\.\w+\.)/).map((x) => filter(table, x.slice(0, x.indexOf('.')), x.slice(x.indexOf('.') + 1), params)).join(' or ')})`)
  return all.length ? ' where ' + all.join(' and ') : ''
}

async function callFunction(who: Who, name: string, args: Record<string, unknown>) {
  const [f] = await sql(`select p.proretset, t.typtype, p.pronargdefaults, p.proargnames[1:p.pronargs] as names,
    array(select format_type(x, null) from unnest(p.proargtypes) x) as types from pg_proc p join pg_type t on t.oid = p.prorettype
    where p.pronamespace = 'public'::regnamespace and p.proname = $1`, [name])
  const names: string[] = f?.names ?? [], given = Object.keys(args)
  if (!f || given.some((k) => !names.includes(k)) || names.slice(0, names.length - f.pronargdefaults).some((k) => !given.includes(k)))
    throw Object.assign(new Error(`Could not find the function public.${name}(${given.join(', ')}) in the schema cache`), { code: 'PGRST202' })
  const rec = given.length ? ` from json_to_record($1) as x(${given.map((k) => `${id(k)} ${f.types[names.indexOf(k)]}`).join(', ')})` : ''
  const call = `public.${id(name)}(${given.map((k) => `${id(k)} => x.${id(k)}`).join(', ')})`
  const rows = f.typtype === 'c' || f.typtype === 'p' || f.proretset
    ? await as(who, rec ? `select f.*${rec}, lateral ${call} f` : `select f.* from ${call} f`, given.length ? [JSON.stringify(args)] : [])
    : await as(who, `select ${call} as f${rec}`, given.length ? [JSON.stringify(args)] : [])
  const plain = rows.map((r) => (f.typtype === 'c' || f.typtype === 'p' ? r : Object.values(r)[0]))
  return f.proretset ? plain : (plain[0] ?? null)
}

/** What the server sent to Supabase's file storage and what it asked the auth server about accounts, besides creating them. */
export const uploads: { path: string; type: string | null; bytes: number }[] = []
export const accountChanges: { id: string; change: Record<string, unknown> }[] = []

async function otherServices(req: Request, path: string): Promise<Response> {
  if (path.startsWith('/storage/v1/object/')) {
    uploads.push({ path: path.replace('/storage/v1/object/', ''), type: req.headers.get('content-type'), bytes: (await req.arrayBuffer()).byteLength })
    return Response.json({ Key: path, Id: 'x' })
  }
  const user = path.replace('/auth/v1/admin/users', '').slice(1)
  if (req.method === 'POST') {
    const { email } = (await req.json()) as { email: string }
    if ((await sql('select 1 from auth.users where email = $1', [email])).length) return Response.json({ code: 422, error_code: 'email_exists', msg: 'A user with this email address has already been registered' }, { status: 422 })
    return Response.json((await sql('insert into auth.users (email) values ($1) returning id, email', [email]))[0])
  }
  if (req.method === 'DELETE') { await sql('delete from auth.users where id = $1', [user]); return Response.json({}) }
  accountChanges.push({ id: user, change: (await req.json()) as Record<string, unknown> })
  return Response.json({ id: user })
}

export async function handle(who: Who, req: Request): Promise<Response> {
  const u = new URL(req.url)
  if (!u.pathname.startsWith('/rest/v1/')) return otherServices(req, u.pathname)
  const table = u.pathname.replace('/rest/v1/', ''), q = u.searchParams
  const reply = (status: number, body: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  // .single() and .maybeSingle() ask for one object instead of a list.
  const answer = (rows: unknown[]) => (!req.headers.get('accept')?.includes('vnd.pgrst.object') ? reply(200, rows) : rows.length === 1 ? reply(200, rows[0])
    : reply(406, { code: 'PGRST116', message: 'Cannot coerce the result to a single JSON object', details: `The result contains ${rows.length} rows`, hint: null }))
  try {
    if (table.startsWith('rpc/')) {
      const r = await callFunction(who, table.slice(4), JSON.parse((await req.text()) || '{}'))
      return Array.isArray(r) ? answer(r) : reply(200, r)
    }
    const params: unknown[] = [], cols = q.has('select') ? parseSelect(q.get('select')!) : [{ name: '*' }], body = req.method === 'POST' || req.method === 'PATCH' ? await req.json() : null
    const back = (req.headers.get('prefer') ?? '').includes('return=representation')
    let text: string
    if (req.method === 'GET') {
      const order = q.get('order')?.split(',').map((o) => { const [c, ...m] = o.split('.'); return `${id(table)}.${id(c)}${m.includes('desc') ? ' desc' : ''}${m.includes('nullslast') ? ' nulls last' : ''}` }).join(', ')
      text = `select ${await columns(table, cols)} from public.${id(table)}${where(table, q, params)}${order ? ' order by ' + order : ''}`
        + (q.has('limit') ? ' limit ' + Number(q.get('limit')) : '') + (q.has('offset') ? ' offset ' + Number(q.get('offset')) : '')
    } else {
      const keys = body ? [...new Set((Array.isArray(body) ? body : [body]).flatMap((r: object) => Object.keys(r)))] : []
      if (req.method === 'POST') {
        params.push(JSON.stringify(Array.isArray(body) ? body : [body]))
        text = `insert into public.${id(table)} (${keys.map(id).join(', ')}) select ${keys.map((k) => 'r.' + id(k)).join(', ')} from json_populate_recordset(null::public.${id(table)}, $1) r`
      } else if (req.method === 'PATCH') {
        params.push(JSON.stringify(body))
        text = `update public.${id(table)} set ${keys.map((k) => `${id(k)} = r.${id(k)}`).join(', ')} from json_populate_record(null::public.${id(table)}, $1) r${where(table, q, params)}`
      } else text = `delete from public.${id(table)}${where(table, q, params)}`
      if (back) text += ` returning ${await columns(table, cols)}`
    }
    // Everything goes through json, like PostgREST: dates and times arrive as text.
    const rows = req.method === 'GET' || back
      ? (await as(who, `with x as (${text}) select row_to_json(x) as j from x`, params)).map((r) => r.j) : (await as(who, text, params), undefined)
    return rows ? answer(rows) : reply(204, undefined)
  } catch (e) {
    const err = e as Error & { code?: string }
    if (!err.code) throw e
    return reply(err.code === '42501' ? 403 : 400, { code: err.code, message: err.message, details: null, hint: null })
  }
}

/** The real supabase-js client, talking to the test database as this caller. `page`: like Next.js while it renders a page, the same GET twice gives the first answer again, unless it has a signal. */
export function api(who: Who = server, o: { page?: boolean } = {}) {
  const seen = new Map<string, Promise<Response>>()
  const call = async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    if (!o.page || req.method !== 'GET' || init?.signal) return handle(who, req)
    if (!seen.has(req.url)) seen.set(req.url, handle(who, req))
    return (await seen.get(req.url)!).clone()
  }
  const sb = createClient<Db>('http://api.test', 'key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: call as typeof fetch },
  })
  // Who is signed in comes from the auth server, which is not here either.
  sb.auth.getUser = (async () => ({ data: { user: who.uid ? { id: who.uid } : null }, error: null })) as unknown as typeof sb.auth.getUser
  return sb
}
