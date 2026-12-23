import { createHmac, randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import { handle } from '../db/api'
import { anon, server, sql, user, type Who } from '../db/helpers'
import { DEMO_CODE, DEMO_PASSWORD } from './seed'

// A stand-in for the rest of Supabase (accounts, file storage) and for Midtrans' payment page. Only for this machine: it accepts one code and one password.
// Realtime is missing on purpose: the pages then fall back to asking again every few seconds.

const secret = randomBytes(32)
const b64 = (s: string) => Buffer.from(s).toString('base64url')
const sign = (s: string) => createHmac('sha256', secret).update(s).digest('base64url')
const hash = (password: string, id: string) => scryptSync(password, id, 32).toString('hex')
const setPassword = (id: string, password: string) => sql('update auth.users set password = $2 where id = $1', [id, hash(password, id)])
const refreshTokens = new Map<string, string>()
const pays = new Map<string, { amount: number; finish: string; status: string | null }>()

function caller(req: IncomingMessage): Who {
  const t = req.headers.authorization?.replace('Bearer ', '') ?? ''
  if (t === process.env.SUPABASE_SECRET_KEY) return server
  const [head, body, sig] = t.split('.')
  return sig && sign(`${head}.${body}`) === sig ? user(JSON.parse(Buffer.from(body, 'base64url').toString()).sub) : anon
}

type Account = { id: string; email: string | null; phone: string | null; password: string | null; banned: boolean }
const profile = (u: Account) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email ?? '', phone: (u.phone ?? '').replace('+', ''), app_metadata: {}, user_metadata: {}, identities: [], created_at: new Date().toISOString() })
function session(u: Account) {
  const expires_in = 7 * 86400, expires_at = Math.floor(Date.now() / 1000) + expires_in, refresh_token = randomUUID()
  refreshTokens.set(refresh_token, u.id)
  const t = `${b64('{"alg":"HS256","typ":"JWT"}')}.${b64(JSON.stringify({ sub: u.id, role: 'authenticated', aud: 'authenticated', exp: expires_at, session_id: randomUUID() }))}`
  return { access_token: `${t}.${sign(t)}`, token_type: 'bearer', expires_in, expires_at, refresh_token, user: profile(u) }
}
const account = async (by: 'id' | 'email' | 'phone', v: string) => (await sql(`select * from auth.users where ${by} = $1`, [v]))[0] as Account | undefined
const no = (error_code: string, msg: string, status = 400) => Response.json({ code: status, error_code, msg }, { status })

async function auth(who: Who, req: Request, path: string, q: URLSearchParams): Promise<Response> {
  if (path === 'user') { const u = who.uid && await account('id', who.uid); return u ? Response.json(profile(u)) : no('bad_jwt', 'invalid token', 401) }
  if (path === 'logout') return new Response(null, { status: 204 })
  if (path === 'otp') return Response.json({})
  const b = (await req.json()) as Record<string, string>
  if (path === 'verify') {
    if (b.token !== DEMO_CODE) return no('otp_expired', 'Token has expired or is invalid', 403)
    const phone = '+' + b.phone.replace('+', '')
    return Response.json(session(await account('phone', phone) ?? (await sql('insert into auth.users (phone) values ($1) returning *', [phone]))[0] as Account))
  }
  if (q.get('grant_type') === 'refresh_token') { const u = await account('id', refreshTokens.get(b.refresh_token) ?? randomUUID()); return u ? Response.json(session(u)) : no('refresh_token_not_found', 'Invalid Refresh Token') }
  const u = await account('email', b.email.toLowerCase())
  return u && !u.banned && (u.password ? hash(b.password, u.id) === u.password : b.password === DEMO_PASSWORD) ? Response.json(session(u)) : no('invalid_credentials', 'Invalid login credentials')
}

const page = (body: string) => new Response(`<!doctype html><meta name=viewport content="width=device-width"><title>Demo payment</title><style>body{font:16px/1.5 system-ui;max-width:360px;margin:15vh auto;padding:0 20px}a{display:block;padding:14px;margin:12px 0;border:1px solid;border-radius:8px;text-align:center;color:inherit}</style>${body}`, { headers: { 'content-type': 'text/html; charset=utf-8' } })

/** Midtrans as our server and the customer's browser see it. Requests for it are sent here by midtrans.mjs. */
async function midtrans(req: Request, url: URL): Promise<Response> {
  if (url.pathname === '/midtrans/snap/v1/transactions') {
    const b = (await req.json()) as { transaction_details: { order_id: string; gross_amount: number }; callbacks: { finish: string } }
    pays.set(b.transaction_details.order_id, { amount: b.transaction_details.gross_amount, finish: b.callbacks.finish, status: null })
    return Response.json({ token: 'demo', redirect_url: `${url.origin}/pay/${b.transaction_details.order_id}` })
  }
  const id = url.pathname.split('/')[url.pathname.startsWith('/pay/') ? 2 : 3], p = pays.get(id)
  if (url.pathname.startsWith('/pay/')) {
    if (!p) return page('<p>This demo payment is gone.')
    if (!url.searchParams.has('do')) return page(`<h1>Demo payment</h1><p>Rp ${p.amount.toLocaleString('id-ID')}. No real money moves.<a href="?do=settlement">Pay</a><a href="?do=wait">Go back without paying</a>`)
    if (url.searchParams.get('do') === 'settlement') p.status = 'settlement'
    return Response.redirect(p.finish)
  }
  return p?.status ? Response.json({ status_code: '200', transaction_status: p.status, gross_amount: `${p.amount}.00`, transaction_id: id, payment_type: 'qris' }) : Response.json({ status_code: '404' }, { status: 404 })
}

async function route(who: Who, req: Request): Promise<Response> {
  const url = new URL(req.url), path = url.pathname
  if (path.startsWith('/midtrans/') || path.startsWith('/pay/')) return midtrans(req, url)
  if (path.startsWith('/storage/v1/object/')) {
    const name = path.replace('/storage/v1/object/', '').replace('public/', '')
    if (req.method === 'GET') { const [f] = await sql('select type, body from storage.objects where name = $1', [name]); return f ? new Response(new Uint8Array(f.body), { headers: { 'content-type': f.type } }) : new Response('not found', { status: 404 }) }
    if (who !== server) return no('forbidden', 'not allowed', 403)
    await sql('insert into storage.objects (name, type, body) values ($1, $2, $3) on conflict (name) do update set type = excluded.type, body = excluded.body', [name, req.headers.get('content-type') ?? '', Buffer.from(await req.arrayBuffer())])
    return Response.json({ Key: name, Id: randomUUID() })
  }
  if (path.startsWith('/auth/v1/') && !path.startsWith('/auth/v1/admin/')) return auth(who, req, path.replace('/auth/v1/', ''), url.searchParams)
  if (path.startsWith('/auth/v1/admin/') && who !== server) return no('not_admin', 'not allowed', 403)
  if (path === '/auth/v1/admin/users') {
    const { password } = (await req.clone().json()) as { password: string }, made = await handle(who, req)
    if (made.ok) await setPassword(((await made.clone().json()) as Account).id, password)
    return made
  }
  if (path.startsWith('/auth/v1/admin/users/') && req.method === 'PUT') {
    const id = path.split('/').pop()!, b = (await req.clone().json()) as { ban_duration?: string; password?: string }
    if (b.ban_duration) await sql('update auth.users set banned = $2 where id = $1', [id, b.ban_duration !== 'none'])
    if (b.password) { await setPassword(id, b.password); for (const [token, uid] of refreshTokens) if (uid === id) refreshTokens.delete(token) } // Supabase ends every session too
  }
  if (!path.startsWith('/rest/v1/') && !path.startsWith('/auth/v1/admin/')) return new Response('not in the demo', { status: 404 })
  return handle(who, req)
}

export async function listen(port: number) {
  // The order that waits for its payment (seed.ts) needs a payment page too.
  for (const p of await sql("select y.id, y.amount, o.ref from payments y join orders o on o.id = y.order_id where y.status = 'pending'")) {
    pays.set(p.id, { amount: p.amount, finish: `${process.env.NEXT_PUBLIC_SITE_URL}/orders/${p.ref}`, status: null })
    await sql('update payments set snap_token = $2, redirect_url = $3 where id = $1', [p.id, 'demo', `http://127.0.0.1:${port}/pay/${p.id}`])
  }
  const s = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(c)).on('end', async () => {
      const body = Buffer.concat(chunks)
      try {
        const r = await route(caller(req), new Request(`http://127.0.0.1:${port}${req.url}`, { method: req.method, headers: Object.entries(req.headers).map(([k, v]) => [k, String(v)] as [string, string]), body: body.length ? new Uint8Array(body) : undefined }))
        res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()))
      } catch (e) { console.error('demo api', req.method, req.url, e); res.writeHead(500, { 'content-type': 'application/json' }).end('{"message":"demo api failed"}') }
    })
  })
  await new Promise<void>((ok, bad) => s.once('error', bad).listen(port, '127.0.0.1', ok))
  return () => new Promise<void>((ok) => { s.closeAllConnections(); s.close(() => ok()) })
}
