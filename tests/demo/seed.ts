import { randomUUID } from 'node:crypto'
import { drinkGroups, type Choice, type DrinkProfile } from '@/lib/options'
import { one, sql } from '../db/helpers'

// Sign in to the demo (npm run demo). Everybody and everything here is made up, and only exists on this machine.
export const DEMO_CODE = '123456' // the code of every phone number
export const DEMO_PASSWORD = 'demo-only-password'
const MEMBER_PHONE = '+6281255500123' // Nadia, a member with orders, points and stamps. Any other number starts a new member.
const ACCOUNTS: [string, string, 'admin' | 'staff', string[]][] = [
  ['Rani', 'manajemen@demo.test', 'admin', []],
  ['Dimas', 'kasir@demo.test', 'staff', ['gmp']],
  ['Rizky', 'kasir2@demo.test', 'staff', ['sem', 'moi']],
]

const MIN = 60_000, DAY = 86400_000
type Item = { id: number; options: string; qty?: number; note?: string; points?: number }
const i = (id: number, options = '', o: Omit<Item, 'id' | 'options'> = {}): Item => ({ id, options, ...o })

let seq = 0
const products = new Map<number, { name: string; price: number; drink_profile: DrinkProfile | null }>()
/** The named choices, and the usual one for the rest, as the app would save them. */
function choices(id: number, named: string): Choice[] {
  const want = named.split(', '), p = products.get(id)!.drink_profile
  const all = (p ? drinkGroups(p, 9000) : []).map((g) => { const c = g.choices.find((x) => want.includes(x.name)) ?? g.choices.find((x) => x.name === g.default)!; return { group: g.name, choice: c.name, price: c.price } })
  return all.some((c) => c.choice === 'Hot') ? all.filter((c) => c.group !== 'Ice') : all
}
async function order(member: string, outlet: string, ago: number, status: string, items: Item[], o: { name?: string; online?: boolean; promo?: number; pickupIn?: number } = {}) {
  const at = new Date(Date.now() - ago), day = new Date(at.getTime() + 7 * 3600_000).toISOString().slice(0, 10), id = randomUUID()
  const lines = items.map((x) => { const p = products.get(x.id)!, options = choices(x.id, x.options), extra = options.reduce((s, c) => s + c.price, 0); return { ...x, options, qty: x.qty ?? 1, name: p.name, unit: (x.points ? 0 : p.price) + extra } })
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0), discount = o.promo ? Math.round(subtotal * o.promo / 100) : 0, total = subtotal - discount
  const used = lines.reduce((s, l) => s + (l.points ?? 0) * l.qty, 0), earned = status === 'completed' ? Math.floor(total / 10000) : 0
  const online = o.online ?? true, paid = status === 'completed' || (online && status !== 'awaiting_payment'), pickup = o.pickupIn === undefined ? null : new Date(Math.ceil((Date.now() + o.pickupIn) / (15 * MIN)) * 15 * MIN)
  const n = String(++seq).padStart(3, '0'), ref = `EE-${outlet.toUpperCase()}-${day.slice(5).replace('-', '')}-${n}`
  await sql(`insert into orders (id, ref, day, outlet_id, member_id, idempotency_key, service, pickup_name, pickup_phone, pickup_at, status, payment_method, payment_status, subtotal, promo_id, promo_name, promo_discount, total, points_used, points_earned, created_at, updated_at)
    select $1, $2, $3, $4, $5, $6, $7, coalesce($8, m.name), m.phone, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $20 from members m where m.user_id = $5`,
  [id, ref, day, outlet, member, id, seq % 3 ? 'take_away' : 'dine_in', o.name ?? null, pickup, status, online ? 'gateway' : 'counter', paid ? 'paid' : 'pending', subtotal, discount ? 1 : null, discount ? 'Christmas 20% off' : null, discount, total, used, earned, at])
  for (const l of lines) await sql('insert into order_items (order_id, product_id, name, qty, unit_price, options, note, is_free, points_cost) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
    [id, l.id, l.name, l.qty, l.unit, JSON.stringify(l.options), l.note ?? '', !!l.points, l.points ?? 0])
  const steps = ['received', 'confirmed', 'preparing', 'ready', 'completed'], last = steps.indexOf(status)
  const events = status === 'awaiting_payment' ? [status] : status === 'cancelled' ? ['received', 'cancelled'] : steps.slice(0, last + 1)
  for (const [k, s] of events.entries()) await sql('insert into order_events (order_id, status, by, at) values ($1, $2, $3, $4)', [id, s, member, new Date(at.getTime() + (k * Math.min(ago, 20 * MIN)) / events.length)])
  if (online) await sql('insert into payments (order_id, amount, status) values ($1, $2, $3)', [id, Math.max(total, 1), paid ? 'paid' : 'pending'])
  if (used) await points(member, 'redeem_hold', -used, at, outlet, id)
  if (earned) await points(member, 'order_earn', earned, at, outlet, id)
  return ref
}
const points = (member: string, kind: string, n: number, at: Date, outlet: string | null = null, orderId: string | null = null) =>
  sql('insert into points_ledger (member_id, kind, points, outlet_id, order_id, source_key, created_at) values ($1, $2, $3, $4, $5, $6, $7)', [member, kind, n, outlet, orderId, randomUUID(), at])

async function member(name: string, phone: string, birthday: string | null, joined: number) {
  const id = randomUUID()
  await sql('insert into auth.users (id, phone) values ($1, $2)', [id, phone])
  await one('ensure_member', { p_user: id, p_phone: phone, p_name: name, p_email: null, p_birthday: birthday })
  await sql(`update members set created_at = $2 where user_id = $1`, [id, new Date(Date.now() - joined)])
  await sql(`delete from points_ledger where member_id = $1`, [id])
  await points(id, 'welcome', 50, new Date(Date.now() - joined))
  return id
}

export async function seed() {
  for (const p of await sql("select p.id, p.name, p.drink_profile, o.price from products p join outlet_products o on o.product_id = p.id and o.outlet_id = 'gmp'")) products.set(p.id, p as never)
  // What an item costs in points comes from its ingredient cost, which only management knows. These are examples.
  const COST: Record<number, number> = { 2001: 4200, 2002: 5400, 2048: 9600, 2003: 10800, 2006: 11400, 2017: 13200, 2011: 13800, 2018: 18000 }
  for (const [id, cost] of Object.entries(COST)) await sql('update outlet_products set ingredient_cost = $2 where product_id = $1', [Number(id), cost])
  await sql("update outlet_products set available = false where outlet_id = 'gmp' and product_id in (2019, 2053)")
  await sql("update outlets set open_time = '00:00', close_time = '23:59'")

  const staff: string[] = []
  for (const [name, email, role, outlets] of ACCOUNTS) {
    const id = randomUUID(); staff.push(id)
    await sql('insert into auth.users (id, email) values ($1, $2)', [id, email])
    await sql('insert into staff (user_id, name, email, role) values ($1, $2, $3, $4)', [id, name, email, role])
    for (const o of outlets) await sql('insert into staff_outlets (user_id, outlet_id) values ($1, $2)', [id, o])
  }

  const month = new Date(Date.now() + 7 * 3600_000).toISOString().slice(5, 7)
  const nadia = await member('Nadia', MEMBER_PHONE, `1996-${month}-14`, 170 * DAY)
  const others: string[] = []
  for (const [k, name] of ['Bimo', 'Sinta', 'Dewi', 'Raka', 'Yusuf', 'Maya', 'Arif', 'Lina', 'Tio', 'Putri', 'Galih', 'Wulan'].entries()) others.push(await member(name, `+62812555001${String(30 + k)}`, null, (20 + k * 9) * DAY))

  // Five weeks of finished orders, busier at weekends and at the larger outlets.
  let r = 7
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  const MENU = [2006, 2006, 2006, 2017, 2017, 2003, 2003, 2018, 2101, 2103, 2002, 2104, 2055, 2056, 2048, 2012]
  for (let d = 35; d >= 1; d--) for (const [outlet, busy] of [['gmp', 5], ['tri', 4], ['sem', 3], ['moi', 3], ['feb', 2], ['tng', 2]] as const) {
    const weekend = [0, 6].includes(new Date(Date.now() - d * DAY).getUTCDay())
    for (let n = Math.round(busy * (weekend ? 1.4 : 1) * (0.6 + rnd() * 0.8)); n > 0; n--) {
      const items = Array.from({ length: 1 + Math.floor(rnd() * 2.4) }, () => i(MENU[Math.floor(rnd() * MENU.length)], '', { qty: rnd() > 0.85 ? 2 : 1 }))
      await order(others[Math.floor(rnd() * others.length)], outlet, d * DAY - rnd() * 8 * 60 * MIN, rnd() > 0.96 ? 'cancelled' : 'completed', items, { online: rnd() > 0.3, promo: d < 3 && rnd() > 0.4 ? 20 : 0 })
    }
  }
  await sql("update orders set payment_status = 'refunded' where status = 'cancelled'") // all but the one below are settled

  for (const [ago, outlet, items] of [[60, 'gmp', [i(2006, 'Iced, Less Sugar'), i(2056)]], [33, 'tri', [i(2017, 'Hot'), i(2048)]], [20, 'gmp', [i(2003, 'Hot, Regular Sugar'), i(2001, '', { points: 14 })]], [5, 'gmp', [i(2006, 'Iced, Less Sugar, Less Ice', { qty: 2 })]]] as [number, string, Item[]][])
    await order(nadia, outlet, ago * DAY, 'completed', items)
  for (const [ago, drinks, amount, no] of [[41, 3, 126000, 'GMP-87412'], [27, 2, 84000, 'GMP-88120'], [9, 2, 90000, 'GMP-88502']] as const) {
    const at = new Date(Date.now() - ago * DAY)
    await one('save_receipt', { p_actor: staff[0], p_member: nadia, p_outlet: 'gmp', p_receipt_no: no, p_amount: amount, p_drinks: drinks })
    await sql('update receipts set created_at = $2 where receipt_no = $1', [no, at])
    await sql('update stamp_events set created_at = $2 where receipt_no = $1', [no, at])
    await sql('update points_ledger set created_at = $2 where receipt_no = $1', [no, at])
  }
  await one('save_receipt', { p_actor: staff[0], p_member: others[0], p_outlet: 'gmp', p_receipt_no: 'GMP-88431', p_amount: 146000, p_drinks: 10 })

  // Today, still open.
  const [bimo, sinta, dewi, raka, yusuf, maya, , lina, , putri, galih, wulan] = others
  await order(maya, 'gmp', 21 * MIN, 'ready', [i(2101, 'Iced, No Ice'), i(2048)], { pickupIn: -5 * MIN })
  await order(yusuf, 'gmp', 17 * MIN, 'ready', [i(2002, 'Iced')], { online: false })
  await order(bimo, 'gmp', 11 * MIN, 'preparing', [i(2055), i(2022, 'Iced, Less Ice')])
  await order(dewi, 'gmp', 7 * MIN, 'confirmed', [i(2006, 'Iced, Less Sugar', { qty: 2, note: 'One without ice, please.' })])
  await order(sinta, 'gmp', 4 * MIN, 'received', [i(2003, 'Hot, Less Sugar'), i(2056)], { online: false, pickupIn: 40 * MIN })
  await order(raka, 'gmp', 2 * MIN, 'received', [i(2017, 'Iced, Oat Milk'), i(2018, 'Iced, Less Ice'), i(2102, 'Iced, Less Sugar')], { promo: 20 })
  await order(nadia, 'gmp', 9 * MIN, 'preparing', [i(2017, 'Hot, Less Sugar'), i(2056)], { promo: 20 })
  await order(nadia, 'gmp', 3 * MIN, 'awaiting_payment', [i(2103, 'Iced')])
  await order(lina, 'gmp', 95 * MIN, 'cancelled', [i(2050), i(2024, 'Iced')])
  await order(putri, 'tri', 3 * MIN, 'received', [i(2104, 'Iced', { qty: 2 })])
  await order(galih, 'tri', 9 * MIN, 'preparing', [i(2004, 'Hot')])
  await order(wulan, 'sem', 6 * MIN, 'confirmed', [i(2103, 'Iced'), i(2049)], { online: false, pickupIn: 30 * MIN })
  // The tier someone had when they ordered, for the favourites per tier in the reports.
  await sql("update orders o set tier_at_completion = private.tier_name((select b.lifetime from private.balance(o.member_id, o.created_at - interval '1 second') b)) where status = 'completed'")
  // The app numbers new orders per outlet and day: go on after the ones above.
  await sql(`insert into order_counters (outlet_id, day, n) select id, (now() at time zone 'Asia/Jakarta')::date, $1 from outlets`, [seq])
}
