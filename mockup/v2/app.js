// Clickable mockup only: everything lives in memory, nothing is sent anywhere.
{
const $ = (s, r = document) => r.querySelector(s)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const rp = (n) => 'Rp\u00a0' + n.toLocaleString('id-ID')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const P = new Map(PRODUCTS.map((p) => [p.id, p]))
const NEW = [2102, 2101, 2103, 2104]
const OAT = 9000
const kitchen = (p) => p.c === 'Snack'
const BAR = PRODUCTS.filter((p) => p.i && !kitchen(p) && p.id !== 2026).map((p) => p.id)
const KIT = PRODUCTS.filter((p) => p.i && kitchen(p)).map((p) => p.id)
const BARCATS = CATS.filter((c) => c !== 'Snack')
const CATNAME = { 'Signature Drinks': 'Signature', 'Matcha Series': 'Matcha', 'Non Coffee': 'Not coffee' }
// Where the drink sits in its photo, so the half disc cuts through the right place.
const POS = { 2001: 38, 2002: 12, 2004: 12, 2005: 40, 2006: 14, 2011: 22, 2012: 30, 2013: 20, 2014: 26, 2015: 28, 2018: 26, 2019: 30, 2024: 38, 2101: 40, 2102: 46, 2103: 46, 2104: 40, 2055: 52, 2056: 60 }

// Sample values: the queue and the points prices do not exist in the data yet.
const QUEUE = { gmp: [5, 8], tri: [2, 4], sem: [9, 14], moi: [0, 3], tng: [3, 6], feb: [1, 4] }
const PTS = { 2001: 14, 2002: 18, 2048: 32, 2003: 36, 2006: 38, 2017: 44, 2011: 46, 2018: 60 }
const TIERS = [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]]
const STAMPS = 7
const STEP = ['Ordered', 'Making', 'Ready', 'Collected']

const hour = (new Date().getUTCHours() + 7) % 24
const day = hour < 11 ? ['Morning', 2003, 2056] : hour < 17 ? ['Afternoon', 2102, 2048] : ['Evening', 2011, 2053]

const S = {
  member: true, name: 'Nadia', outlet: 'gmp', bag: [], pts: 86, life: 412, bday: false, mode: 'take', slot: 'ASAP', pay: 'now', q: null, side: 'bar',
  a: day[1], z: day[2], it: null, sheet: null, back: 'order', cur: null, orders: [
    { no: '009', ref: 'EE-GMP-1218-009', outlet: 'gmp', step: 3, date: '18 December', total: 84000, lines: [{ id: 2006, q: 2, o: ['Iced', 'Less Sugar', 'Regular Milk', 'Less Ice'], u: 42000 }] },
    { no: '021', ref: 'EE-TRI-1211-021', outlet: 'tri', step: 3, date: '11 December', total: 83000, lines: [{ id: 2017, q: 1, o: ['Hot', 'Regular Sugar', 'Regular Milk'], u: 45000 }, { id: 2048, q: 1, o: [], u: 38000 }] },
  ],
}

const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', min: '<path d="M5 12h14"/>', ck: '<path d="M5 12l5 5 9-10"/>',
  s: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>', sw: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>',
}
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`

// ---- the discs: `e` is cut in two, `plus` in four (clockwise from the top left) ----
const E2 = ['M2 47.5A48 48 0 0 1 98 47.5Z', 'M2 52.5A48 48 0 0 0 98 52.5Z']
const E4 = ['M47.5 2A48 48 0 0 0 2 47.5H47.5Z', 'M52.5 2A48 48 0 0 1 98 47.5H52.5Z', 'M98 52.5A48 48 0 0 1 52.5 98V52.5Z', 'M47.5 98A48 48 0 0 1 2 52.5H47.5Z']
const svg = (paths, cls) => `<svg class="disc" viewBox="0 0 100 100" aria-hidden="true">${paths.map((d, i) => `<path d="${d}" class="${cls[i]}"/>`).join('')}</svg>`
const e2 = (t, u) => svg(E2, ['t ' + (t ? 'f' : ''), 'u ' + (u ? 'f' : '')])
const plus = (n, now = -1, cls = '') => svg(E4, [0, 1, 2, 3].map((i) => `q${i + 1} ${i < n ? 'f' : ''} ${i === now ? 'now ' + cls : ''}`))
const luwak = (h) => `<img src="../img/luwak-detail.svg" alt="" ${h ? `style="height:${h}px"` : ''}>`

const ph = (p, extra = '') => `<span class="ph ${kitchen(p) ? 'dn' : 'up'} ${extra}">${p.i ? `<img src="../img/${p.i}" alt="" loading="lazy">` : `<img src="../img/luwak.svg" alt="" style="height:46%;width:auto;opacity:.16">`}</span>`
const top = (t, back) => `<header class="top"><button class="ic" data-a="go" data-v="${back}" aria-label="Back">${ic('back')}</button><h2>${t}</h2></header>`
const out = (id = S.outlet) => OUTLETS.find((o) => o.id === id)
const short = (o) => o.n.replace('E+E ', '')

// ---- bag ----
const held = () => S.bag.reduce((n, l) => n + (l.free || 0) * l.q, 0)
const total = () => S.bag.reduce((n, l) => n + l.u * l.q, 0)
const count = (b = S.bag) => b.reduce((n, l) => n + l.q, 0)
const earns = (t) => Math.floor(t / 10000)
const groups = (p) => {
  const k = p.k, g = []
  if (!k) return g
  if (k.temps === 'both') g.push(['Temperature', ['Iced', 'Hot']])
  if (k.sugar) g.push(['Sweetness', ['Regular Sugar', 'Less Sugar']])
  if (k.milk) g.push(['Milk', ['Regular Milk', 'Oat Milk']])
  if (k.ice && k.temps !== 'hot') g.push(['Ice', ['Regular Ice', 'Less Ice', 'No Ice']])
  return g
}
const defaults = (p) => Object.fromEntries(groups(p).map(([n, c]) => [n, c[0]]))
const chosen = (sel) => Object.entries(sel).filter(([n]) => !(n === 'Ice' && sel.Temperature === 'Hot')).map(([, v]) => v)
const unit = (p, o) => p.p + (o.includes('Oat Milk') ? OAT : 0)
function put(id, o, q, free) {
  const u = free ? (o.includes('Oat Milk') ? OAT : 0) : unit(P.get(id), o)
  const same = S.bag.find((l) => l.id === id && !l.free === !free && l.o.join() === o.join())
  if (same) same.q += q; else S.bag.push({ id, o, q, u, free })
}
const says = (o) => esc(o.filter((x) => !x.startsWith('Regular')).join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase()))
const line = (l, i) => `<div class="ln">${ph(P.get(l.id))}<span><span class="b">${P.get(l.id).n}</span>${says(l.o) ? `<br><span class="mut sm">${says(l.o)}</span>` : ''}<br><span class="sm">${l.free ? `${l.free * l.q} points` : rp(l.u * l.q)}</span></span>${i === undefined ? `<span class="mut">${l.q} ×</span>` : `<span class="qty"><button data-a="bq" data-i="${i}" data-v="-1" aria-label="One less ${P.get(l.id).n}">${ic('min')}</button><b>${l.q}</b><button data-a="bq" data-i="${i}" data-v="1" aria-label="One more ${P.get(l.id).n}">${ic('plus')}</button></span>`}</div>`

// ---- the shelf: ten drawn cups, filled one by one ----
const CW = [56, 74, 64, 54, 58, 52, 54, 58, 66, 46]
const shelf = (n, k = .82) => [0, 5].map((s) => `<span class="bd2">${CUPS.slice(s, s + 5).map(([a, b], j) => `<img src="../img/${s + j < n ? b : a}" alt="" style="width:${Math.round(CW[s + j] * k)}px">`).join('')}</span>`).join('')

// ---- screens ----
const V = {
  today: () => {
    const a = P.get(S.a), z = P.get(S.z), live = S.orders.find((o) => o.live && o.step < 3), last = S.orders.find((o) => o.step === 3)
    return `<div class="hi"><h2 class="d">${S.member ? `${day[0]}, ${S.name}` : 'Good ' + day[0].toLowerCase()}</h2>${S.member ? `<button class="ic" data-a="qr" aria-label="Show my member code">${ic('qr')}</button>` : `<button class="btn s g" data-a="go" data-v="join">Log in</button>`}</div>
    ${live ? `<button class="live" data-a="open" data-v="${live.ref}">${plus(live.step + 1)}<span class="f1"><span class="b">Order ${live.no}</span><br>${['We have it', 'Being made now', 'Ready at the counter'][live.step]}</span>${ic('r')}</button>` : ''}
    <div class="pair" id="pair"><button class="a" data-a="turn" data-v="a" aria-label="${a.n}. Show another drink"><img src="../img/${a.i}" alt="" style="object-position:50% ${POS[a.id] ?? 45}%"><span>${ic('sw')}</span></button><button class="z" data-a="turn" data-v="z" aria-label="${z.n}. Show another plate"><img src="../img/${z.i}" alt="" style="object-position:50% ${POS[z.id] ?? 45}%"><span>${ic('sw')}</span></button></div>
    <div class="ptx"><h3 class="d"><button data-a="item" data-v="${a.id}">${a.n}</button> + <button data-a="item" data-v="${z.id}">${z.n}</button></h3>
      <div class="act"><button class="btn" data-a="both">Add both, ${rp(a.p + z.p)}</button><button class="btn g" data-a="spin">Surprise me</button></div></div>
    <div class="pad">
      ${S.member && last ? `<h2 class="h">Your usual</h2><div class="us">${ph(P.get(last.lines[0].id))}<span><span class="b">${last.lines.map((l) => (l.q > 1 ? l.q + ' ' : '') + P.get(l.id).n).join(' + ')}</span><br><span class="mut sm">${says(last.lines[0].o)}</span></span><button class="btn s g" data-a="again" data-v="${last.ref}">Again</button></div>` : ''}
      <h2 class="h">${S.member ? `${10 - STAMPS} cups to a free one` : 'Fill the shelf, drink for free'}</h2><button class="shelf" data-a="go" data-v="shelf" aria-label="Open my cup shelf">${shelf(S.member ? STAMPS : 0)}</button>
      <h2 class="h">New at the bar</h2><div class="hs">${NEW.map((id) => { const p = P.get(id); return `<button class="mini" data-a="item" data-v="${id}">${ph(p)}<span class="b">${p.n}</span><br><span class="mut">${rp(p.p)}</span></button>` }).join('')}</div>
    </div>`
  },

  order: () => {
    const [c, m] = QUEUE[S.outlet]
    return `<div class="oh row" style="align-items:flex-start"><button class="at f1" data-a="go" data-v="outlets"><span class="d" style="font-size:27px">Pick up at <u>${short(out())}</u></span><br><span class="mut">${c ? `${c} cups ahead of you, about ${m} minutes` : `Nobody ahead of you, about ${m} minutes`}</span></button><button class="ic" data-a="find" aria-label="Search the menu">${ic(S.q === null ? 's' : 'x')}</button></div>
      <div class="sw">${S.q === null ? `<div class="two" role="group" aria-label="Menu">${[['bar', 'Bar'], ['kit', 'Kitchen']].map(([k, n]) => `<button class="${S.side === k ? 'on' : ''}" aria-pressed="${S.side === k}" data-a="side" data-v="${k}">${n}</button>`).join('')}</div>
        ${S.side === 'bar' ? `<div class="ch" id="ch">${BARCATS.map((n, i) => `<button class="${i ? '' : 'on'}" data-a="cat" data-v="${i}">${CATNAME[n] ?? n}</button>`).join('')}</div>` : ''}` : `<input class="srch" id="q" type="search" placeholder="Latte, matcha, fries" aria-label="Search the menu" value="${esc(S.q)}">`}</div>
      <div id="list">${menuList()}</div>`
  },

  item: () => {
    if (!S.it) S.it = { id: 2003, sel: defaults(P.get(2003)), q: 1, half: false }
    const { id, sel, q, half } = S.it, p = P.get(id), k = kitchen(p), o = chosen(sel), hot = sel.Temperature === 'Hot'
    const g = groups(p), mate = P.get(k ? 2003 : p.c === 'Coffee' ? 2056 : 2048), sum = unit(p, o) * q + (half ? mate.p : 0)
    return `<div class="im"><button class="ic" data-a="go" data-v="${S.back}" aria-label="Back">${ic('back')}</button>${ph(p, p.i ? '' : 'none')}</div>
      <div class="pad" style="padding-bottom:24px"><h2 class="d nm">${p.n}</h2><p class="mut">${esc(p.d ?? '')}</p>
      <div class="ds">${g.filter(([n]) => n !== 'Ice').map(([n, c]) => `<fieldset class="ed"><legend>${n}</legend><div class="o">${c.map((v) => `<button class="${sel[n] === v ? 'on' : ''}" aria-pressed="${sel[n] === v}" data-a="pick" data-g="${n}" data-v="${v}">${v.replace(/ (Sugar|Milk)$/, '')}${v === 'Oat Milk' ? '<br>+ 9.000' : ''}</button>`).join('')}</div></fieldset>`).join('')}</div>
      ${g.filter(([n]) => n === 'Ice').map(([n, c]) => `<fieldset class="tri"><legend>Ice</legend><div class="o">${c.map((v) => `<button class="${sel[n] === v && !hot ? 'on' : ''}" aria-pressed="${sel[n] === v && !hot}" ${hot ? 'disabled' : ''} data-a="pick" data-g="${n}" data-v="${v}">${v.replace(' Ice', '')}</button>`).join('')}</div></fieldset>`).join('')}
      <button class="half" data-a="mate" aria-pressed="${half}">${ph(mate)}<span><span class="b">${k ? 'Add a drink' : 'Add a plate'}</span><br>${mate.n}<br><span class="mut sm">${rp(mate.p)}</span></span><span class="ck">${ic(half ? 'ck' : 'plus')}</span></button></div>
      <div class="buy"><span class="qty"><button data-a="q" data-v="-1" aria-label="One less">${ic('min')}</button><b>${q}</b><button data-a="q" data-v="1" aria-label="One more">${ic('plus')}</button></span><button class="btn" data-a="add">${half ? 'Add both' : 'Add'}, ${rp(sum)}</button></div>`
  },

  outlets: () => top('Where to?', S.back2 || 'order') + `<div class="pad"><span class="ph up" style="height:200px;border-radius:175px 175px 6px 6px;margin:6px 0 20px"><img src="../img/c677e98e5fd6.webp" alt="The E+E bar at Gajah Mada Plaza"></span>${OUTLETS.map((o) => `<button class="out" data-a="outlet" data-v="${o.id}" aria-pressed="${o.id === S.outlet}"><span><span class="d">${short(o)}</span><br><span class="mut">${o.s === short(o) ? '' : o.s + ', '}${o.city}. About ${QUEUE[o.id][1]} minutes</span></span>${e2(o.id === S.outlet, o.id === S.outlet)}</button>`).join('')}</div>`,

  checkout: () => {
    if (!S.bag.length) return top('Your order', 'order') + `<div class="empty">${luwak()}<p class="d">Nothing in here yet</p><p class="mut">Start with a drink, add a plate if you are hungry.</p><button class="btn w" data-a="sample">Fill in a sample order</button></div>`
    const t = total(), m = QUEUE[S.outlet], h = held()
    return top('Your order', 'order') + `<div class="pad"><p class="sen">Pick up at <button data-a="go" data-v="outlets"><u>${short(out())}</u></button> <button data-a="show" data-v="time"><u>${S.slot === 'ASAP' ? `in about ${m[1]} minutes` : 'at ' + S.slot}</u></button>, to <button data-a="show" data-v="mode"><u>${S.mode === 'take' ? 'take away' : 'have here'}</u></button>${S.name ? `, for <button data-a="show" data-v="who"><u>${esc(S.name)}</u></button>.` : '. <button data-a="show" data-v="who"><u>Add your name</u></button>.'}</p>
      <div style="margin-top:26px">${S.bag.map(line).join('')}</div>
      <button class="link" data-a="${S.member ? 'spend' : 'go'}" data-v="join"><span>${S.member ? `Use points for something free` : `Log in and earn ${earns(t)} points`}</span><span class="row" style="gap:6px">${S.member ? `${S.pts - h} points` : ''}${ic('r')}</span></button>
      <h3 class="h">How to pay</h3>${[['now', 'Now', 'QRIS, e-wallet or bank transfer'], ['counter', 'At the counter', 'When you pick it up']].map(([v, n, d]) => `<button class="opt" aria-pressed="${S.pay === v}" data-a="pay" data-v="${v}">${e2(S.pay === v, S.pay === v)}<span><span class="b">${n}</span><br><span class="mut sm">${d}</span></span></button>`).join('')}
      <div class="tot"><span>Total${h ? `, plus ${h} points` : ''}</span><b class="d">${rp(t)}</b></div>${S.member && t ? `<p class="mut sm">You earn ${earns(t)} points when you collect.</p>` : ''}</div>
      <div class="pay"><button class="btn w" data-a="place">${S.pay === 'now' && t ? 'Pay ' + rp(t) : 'Place order'}</button></div>`
  },

  track: () => {
    const o = S.cur || S.orders[0], n = o.step, m = QUEUE[o.outlet][1]
    const msg = [`Got it. The bar starts in a moment, about ${m} minutes in all.`, `Your order is being made. About ${Math.max(2, m - 3)} minutes left.`, `It's ready. Show ${o.no} at the counter.`, S.member ? `Enjoy. You earned ${earns(o.total)} points.` : 'Enjoy your order.'][n]
    return `<div class="tr">${top('Your number', o.live && n < 3 ? 'today' : 'you')}<p class="d no">${o.no}</p>
      <div class="wheel">${plus(n + 1, n)}<ol aria-label="Order progress">${STEP.map((s, i) => `<li class="${i <= n ? 'f' : ''}" ${i === n ? 'aria-current="step"' : ''}>${s}</li>`).join('')}</ol></div>
      <div class="say">${luwak()}<p>${msg}</p></div></div>
      <div class="pad" style="padding-top:20px"><p style="margin-bottom:12px"><span class="b">${out(o.outlet).n}</span>, ${out(o.outlet).s}<br><span class="mut sm">Order ${o.ref}</span></p>${o.lines.map((l) => line(l)).join('')}<div class="tot"><span>Total</span><b class="d">${rp(o.total)}</b></div>
      ${n === 3 ? `<button class="btn w g" style="margin-top:18px" data-a="again" data-v="${o.ref}">Order this again</button>` : ''}</div>`
  },

  you: () => {
    if (!S.member) return V.join()
    const i = TIERS.findLastIndex((t) => S.life >= t[1]), nx = TIERS[i + 1]
    return `<div class="hi"><h2 class="d">${S.name}</h2></div><div class="pad"><div class="card"><span><span class="d pt">${S.pts}</span><br>points</span><button class="q" data-a="qr" aria-label="Show my member code">${code()}</button><button class="btn" data-a="spend">Spend points</button></div>
      <button class="tier" data-a="go" data-v="tiers">${plus(i + 1, nx ? i + 1 : -1)}<span><span class="d" style="font-size:26px">${TIERS[i][0]}</span><br><span class="mut">${nx ? `${nx[1] - S.life} more points to ${nx[0]}` : 'As high as it goes'}</span></span>${ic('r')}</button>
      <h2 class="h">${10 - STAMPS} cups to a free one</h2><button class="shelf" data-a="go" data-v="shelf" aria-label="Open my cup shelf">${shelf(STAMPS)}</button>
      <h2 class="h">Past orders</h2>${S.orders.map((o) => `<div class="us" style="border-top:1px solid var(--line);padding:12px 0;grid-template-columns:1fr auto"><button data-a="open" data-v="${o.ref}"><span class="b">${o.lines.map((l) => (l.q > 1 ? l.q + ' ' : '') + P.get(l.id).n).join(' + ')}</span><br><span class="mut sm">${o.date}, ${short(out(o.outlet))}, ${rp(o.total)}</span></button>${o.step === 3 ? `<button class="btn s g" data-a="again" data-v="${o.ref}">Again</button>` : `<span class="b">${STEP[o.step]}</span>`}</div>`).join('')}
      <div style="margin-top:26px"><button class="link" data-a="show" data-v="hist">Points history${ic('r')}</button><button class="link" data-a="soon">Name, email and birthday${ic('r')}</button></div></div>`
  },

  points: () => {
    const av = S.pts - held(), L = Object.entries(PTS), row = ([id, c]) => `<div class="rw">${ph(P.get(+id))}<span><span class="b">${P.get(+id).n}</span><br><span class="mut sm">${c <= av ? c + ' points' : `${c - av} more points to go`}</span></span>${c <= av ? `<button class="btn s" data-a="free" data-v="${id}">Get it</button>` : plus(Math.floor((av / c) * 4)).replace('class="disc"', 'class="disc" style="width:38px;height:38px"')}</div>`
    const yes = L.filter(([, c]) => c <= av), no = L.filter(([, c]) => c > av)
    return top('Spend points', S.back3 || 'you') + `<div class="pad"><p class="d" style="font-size:76px;letter-spacing:-.07em;line-height:1;margin-top:6px">${av}</p><p class="mut">14 of these expire on 30 January.</p>
      ${S.bday ? '' : `<button class="live" style="width:100%;margin:20px 0 0;padding:14px 16px 14px 24px" data-a="bday"><span class="f1"><span class="b">It's your birthday month</span><br>Take 50 points, on us</span><span class="btn s">Take</span></button>`}
      ${yes.length ? `<h3 class="h">Yours right now</h3>${yes.map(row).join('')}` : ''}${no.length ? `<h3 class="h">Getting closer</h3>${no.map(row).join('')}` : ''}</div>`
  },

  tiers: () => {
    const i = TIERS.findLastIndex((t) => S.life >= t[1])
    return top('Your tier', 'you') + `<div class="pad"><p style="font-size:19px;line-height:1.35;margin:10px 0 24px">Every point you have ever earned counts, spent or not. ${S.life} so far, and it never goes down.</p>
      <ul class="tl">${TIERS.map(([n, a], k) => `<li class="${k === i ? 'me' : ''}">${plus(k + 1)}<span class="d" style="font-size:25px">${n}</span><span>${k === i ? 'You are here' : a ? `from ${a}` : 'from the start'}</span></li>`).join('')}</ul>
      <h3 class="h">Same for every tier</h3><p>Order ahead, points on every order, the cup shelf, and 50 points in your birthday month.</p></div>`
  },

  shelf: () => top('Cup shelf', S.member ? 'you' : 'today') + `<div class="pad"><p class="d" style="font-size:34px;margin:12px 0 26px">${S.member ? `${STAMPS} cups filled, ${10 - STAMPS} to go` : 'Ten cups, then one free'}</p>
      <div class="shelf big-shelf">${shelf(S.member ? STAMPS : 0, 1)}</div>
      <button class="btn w" style="margin-top:28px" data-a="qr">${S.member ? 'Show my code' : 'Join and start filling'}</button>
      <h3 class="h">How it fills</h3><ol class="steps"><li><b>1</b>Buy a drink at the counter.</li><li><b>2</b>Show your code. The barista fills one cup per drink.</li><li><b>3</b>All ten full? The next drink is free.</li></ol><p class="mut" style="margin-top:8px">Orders from this app earn points, not cups.</p></div>`,

  join: () => `<div style="padding:44px 24px 32px">${luwak(132)}<h2 class="d" style="font-size:36px;margin:26px 0 8px">Come in, take 50 points</h2><p class="mut" style="margin-bottom:26px">Your phone number is your membership.</p>
      <form id="jf"><label class="b">Phone number<input class="inp" type="tel" inputmode="tel" placeholder="0812 555 0123" autocomplete="off"></label><button class="btn w" style="margin-top:14px">Send me a code</button></form><p class="mut sm" style="margin-top:14px">Mockup: no code is sent, you go straight in.</p></div>`,
}

function menuList() {
  const card = (p) => `<button class="pc ${kitchen(p) ? 'k' : ''}" data-a="item" data-v="${p.id}">${ph(p)}<span class="pl">${ic('plus')}</span><span class="n">${p.n}</span><span class="mut">${rp(p.p)}${NEW.includes(p.id) ? ', new' : ''}</span></button>`
  const text = (p) => `<button data-a="item" data-v="${p.id}"><span>${p.n}</span><span class="mut">${rp(p.p)}</span>${ic('plus')}</button>`
  const block = (L) => `${L.some((p) => p.i) ? `<div class="gr">${L.filter((p) => p.i).map(card).join('')}</div>` : ''}${L.some((p) => !p.i) ? `<div class="board">${L.filter((p) => !p.i).map(text).join('')}</div>` : ''}`
  if (S.q !== null) {
    const q = S.q.trim().toLowerCase(), f = PRODUCTS.filter((p) => q && p.n.toLowerCase().includes(q))
    return f.length ? `<section class="cat">${block(f)}</section>` : `<div class="empty">${luwak(90)}<p class="mut">${q ? 'Nothing by that name. Try a shorter word.' : 'Type the name of a drink or a plate.'}</p></div>`
  }
  if (S.side === 'kit') return `<section class="cat">${block(PRODUCTS.filter(kitchen))}</section>`
  return BARCATS.map((c, i) => `<section class="cat" data-s="${i}"><h3 class="d">${c === 'Signature Drinks' ? '<img class="lw" src="../img/luwak.svg" alt="">' : ''}${CATNAME[c] ?? c}</h3>${block(PRODUCTS.filter((p) => p.c === c))}</section>`).join('')
}

// ---- sheets ----
let qrSvg
const code = () => { if (!qrSvg) { const q = qrcode(0, 'M'); q.addData('EE-MOCKUP'); q.make(); qrSvg = q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }) } return qrSvg }
const sheet = (t, body) => `<div class="bd" data-a="close"></div><section class="sh" role="dialog" aria-modal="true" aria-label="${t}"><div class="hd"><h2 class="d">${t}</h2><button class="ic" data-a="close" aria-label="Close">${ic('x')}</button></div><div class="bdy">${body}</div></section>`
const H = {
  time: () => sheet('When?', `<div class="sl">${['ASAP', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30'].map((t) => `<button class="${S.slot === t ? 'on' : ''}" aria-pressed="${S.slot === t}" data-a="slot" data-v="${t}">${t === 'ASAP' ? `As soon as possible, about ${QUEUE[S.outlet][1]} minutes` : t}</button>`).join('')}</div>`),
  mode: () => sheet('Here or away?', `<div class="ed xl" style="margin:0 auto"><div class="o">${[['here', 'Have here'], ['take', 'Take away']].map(([v, n]) => `<button class="${S.mode === v ? 'on' : ''}" aria-pressed="${S.mode === v}" data-a="mode" data-v="${v}">${n}</button>`).join('')}</div></div>`),
  who: () => sheet('Who picks it up?', `<form id="wf"><label class="b">Name<input class="inp" id="wn" value="${esc(S.name)}" maxlength="60" autocomplete="off"></label><label class="b" style="display:block;margin-top:14px">Phone number<input class="inp" type="tel" value="${S.member ? '0812 555 0123' : ''}" placeholder="0812 555 0123" autocomplete="off"></label><button class="btn w" style="margin-top:16px">Save</button></form>`),
  qr: () => sheet('Your code', `<p class="mut">Show it at the counter for points and cups.</p><div class="qr">${code()}</div><p class="d" style="text-align:center;font-size:28px">${S.name}</p>`),
  hist: () => sheet('Points history', [['18 December', 'Order at GMP', '+8'], ['11 December', 'Order at Trisakti', '+8'], ['2 December', 'A Latte, on points', '−36'], ['22 November', 'Receipt at GMP', '+56'], ['1 November', 'Welcome', '+50']].map(([d, t, n]) => `<div class="link"><span>${t}<br><span class="mut sm">${d}</span></span><span class="d" style="font-size:22px">${n}</span></div>`).join('')),
}

// ---- notes beside the phone ----
const N = {
  today: ['Hari ini', 'Halaman pembuka adalah logonya: satu lingkaran, minuman di atas, makanan di bawah. Ketuk satu sisi untuk mengganti, atau “Surprise me” untuk memutar keduanya. Pasangan awal berganti pagi, siang, dan malam.', 'Foto promo besar, kartu sapaan, serta tombol Pickup dan Delivery, seperti Chagee.'],
  order: ['Pesan', 'Menu dibagi dua seperti nama tokonya: Bar dan Kitchen. Foto minuman melengkung di atas, makanan melengkung di bawah, jadi keduanya selalu tampak sebagai separuh dari satu pasangan. Item tanpa foto menjadi daftar harga, bukan kotak kosong.', 'Kategori di sisi kiri dan daftar produk di kanan.'],
  item: ['Pilih racikan', 'Tiap pilihan adalah lingkaran “e” yang terbelah: ketuk separuh yang diinginkan. Di bawahnya ada separuh pasangannya, yang bisa ikut masuk dengan satu ketukan.', 'Panel dari bawah dengan tombol kotak.'],
  outlets: ['Pilih outlet', 'Nama outlet ditulis besar, dan lingkaran penuh menandai pilihan Anda. Lama tunggu masih contoh.', 'Kartu store dengan jarak dan tanda hati.'],
  checkout: ['Pesanan', 'Detail pengambilan ditulis sebagai satu kalimat. Bagian bergaris bawah bisa diketuk untuk diubah. Isi bag langsung diatur di sini, jadi tidak ada panel bag terpisah.', 'Baris-baris store, waktu, dan dua tombol Dine in / Take away.'],
  track: ['Lacak pesanan', 'Lingkaran “+” di logo punya empat bagian, sama dengan jumlah tahap pesanan. Bagiannya terisi satu per satu, dan luwak e+e yang memberi kabar. Di mockup ini statusnya maju tiap 6 detik.', 'Nomor besar dengan empat ikon berjajar.'],
  you: ['Kamu', 'Poin dan kode member di satu kartu, lalu tier, rak cangkir, dan pesanan lama. Tidak perlu tab Orders: pesanan yang berjalan tampil di halaman Today.', 'Kartu tier perak, dua kotak poin dan voucher, tab Orders terpisah.'],
  points: ['Tukar poin', 'Diurutkan dari pertanyaan pelanggan: apa yang bisa saya ambil sekarang, dan apa yang sudah dekat. Harga poin masih contoh.', 'Tab Points store dan My rewards.'],
  tiers: ['Tier', 'Empat tier, empat bagian lingkaran: Bronze seperempat, Platinum penuh. Aturan poinnya tidak berubah.', 'Tabel keuntungan per tier.'],
  shelf: ['Rak cangkir', 'Kartu stamp menjadi rak kedai berisi sepuluh cangkir gambar tangan e+e. Tiap minuman di kasir mengisi satu cangkir. Aturannya tetap 10 gratis 1.', 'Banner stamp dan kisi angka 1 sampai 10.'],
  join: ['Masuk', 'Luwak yang menyambut tamu. Alurnya tetap nomor HP lalu kode.', 'Formulir polos.'],
}
const JUMP = ['today', 'order', 'item', 'outlets', 'checkout', 'track', 'you', 'points', 'tiers', 'shelf']

// ---- render ----
let scr = 'today'
$('#tabs').innerHTML = [['today', 'Today', e2()], ['order', 'Order', plus(0)], ['you', 'You', e2()]].map(([k, t, d]) => `<button data-a="go" data-v="${k}">${d}${t}<em hidden></em></button>`).join('')
const near = (el) => el?.dataset?.a && `[data-a="${el.dataset.a}"]` + ['v', 'g', 'i'].map((k) => (el.dataset[k] === undefined ? '' : `[data-${k}="${el.dataset[k]}"]`)).join('')
function draw(keep) {
  if (!S.member && ['points', 'tiers'].includes(scr)) scr = 'join'
  const v = $('#view'), y = keep ? v.scrollTop : 0, f = keep && v.contains(document.activeElement) ? near(document.activeElement) : null
  v.innerHTML = V[scr]()
  v.scrollTop = y
  if (f) $(f, v)?.focus({ preventScroll: true })
  const tab = ['today', 'order', 'you'].includes(scr) ? scr : scr === 'join' ? 'you' : null
  $('#tabs').hidden = !tab
  for (const b of $('#tabs').children) { const on = b.dataset.v === tab; b.className = on ? 'on' : ''; on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') }
  bar()
  $('#jump').innerHTML = JUMP.map((k) => `<button class="${k === scr ? 'on' : ''}" data-a="go" data-v="${k}">${N[k][0]}</button>`).join('')
  $('#asMember').className = S.member ? 'on' : ''; $('#asGuest').className = S.member ? '' : 'on'
  const n = N[scr === 'you' && !S.member ? 'join' : scr]
  $('#notes').innerHTML = `<h2>${n[0]}</h2><section><h3>Ciri khas di sini</h3><p>${n[1]}</p></section><section><h3>Yang diganti dari versi pertama</h3><p>${n[2]}</p></section>`
}
function bar() {
  const c = count(), e = $('em', $('#tabs').children[1])
  e.hidden = !c || scr === 'order'; e.textContent = c
  $('#bar').innerHTML = scr === 'order' && c ? `<button class="bag" data-a="go" data-v="checkout"><span class="st">${S.bag.slice(0, 3).map((l) => ph(P.get(l.id))).join('')}</span><span class="f1">${c} ${c === 1 ? 'item' : 'items'}, ${rp(total())}</span><span class="b">Review order</span></button>` : ''
}
let lastFocus = null
function show(name) {
  const was = S.sheet
  if (name && !was) lastFocus = near(document.activeElement)
  S.sheet = name
  $('#sheet').innerHTML = name ? H[name]() : ''
  if (name) $('#sheet .sh button:not(.ic), #sheet input')?.focus({ preventScroll: true })
  else if (was && lastFocus) $(lastFocus, $('#view'))?.focus({ preventScroll: true })
}
$('#view').addEventListener('scroll', () => {
  if (scr !== 'order' || S.side !== 'bar' || S.q !== null) return
  const v = $('#view'), h = $('.sw').offsetHeight
  let on = 0
  for (const s of v.querySelectorAll('.cat')) if (s.offsetTop <= v.scrollTop + h + 60) on = +s.dataset.s
  if (v.scrollTop + v.clientHeight >= v.scrollHeight - 2) on = BARCATS.length - 1
  const ch = $('#ch')
  if (ch.children[on].className === 'on') return
  ;[...ch.children].forEach((b, i) => { b.className = i === on ? 'on' : '' })
  ch.scrollTo({ left: ch.children[on].offsetLeft - 20, behavior: still.matches ? 'auto' : 'smooth' })
}, { passive: true })
let tt
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = '' }, 1900) }
const go = (n) => { show(null); if (location.hash.slice(1) === n) { scr = n; draw() } else location.hash = n }
const route = () => { const h = location.hash.slice(1); scr = V[h] ? h : 'today'; show(null); S.q = null; draw() }

// ---- the pair ----
const next = (L, id) => L[(L.indexOf(id) + 1) % L.length]
const other = (L, id) => { const R = L.filter((x) => x !== id); return R[Math.floor(Math.random() * R.length)] }
const spinTo = (from, to, ease) => $('#pair').animate({ rotate: [from + 'deg', to + 'deg'] }, { duration: 380, easing: ease, fill: 'backwards' }).finished

const A = {
  go: (v) => { if (v === 'outlets') S.back2 = scr === 'checkout' ? 'checkout' : 'order'; go(v) },
  as: (v) => { S.member = v === '1'; S.name = S.member ? 'Nadia' : ''; S.bag = S.bag.filter((l) => S.member || !l.free); draw() },
  soon: () => toast('Not part of this mockup'),
  turn: (v) => {
    S[v] = next(v === 'a' ? BAR : KIT, S[v]); draw(1)
    if (!still.matches) $(`#pair .${v} img`).animate({ transform: [`translateX(${v === 'a' ? 100 : -100}%)`, 'none'] }, { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' })
  },
  spin: async () => {
    if (S.busy) return
    S.busy = true
    if (!still.matches) await spinTo(0, 180, 'cubic-bezier(.6,0,1,.7)')
    S.a = other(BAR, S.a); S.z = other(KIT, S.z)
    if (scr === 'today') { draw(1); if (!still.matches) spinTo(180, 360, 'cubic-bezier(0,.4,.3,1)') }
    S.busy = false
  },
  both: () => { put(S.a, chosen(defaults(P.get(S.a))), 1); put(S.z, [], 1); draw(1); toast('Both are in your order') },
  outlet: (v) => { S.outlet = v; go(S.back2 === 'checkout' ? 'checkout' : 'order') },
  side: (v) => { S.side = v; draw() },
  cat: (v) => { const s = $(`.cat[data-s="${v}"]`); $('#view').scrollTo({ top: s.offsetTop - $('.sw').offsetHeight + 1, behavior: still.matches ? 'auto' : 'smooth' }) },
  find: () => { S.q = S.q === null ? '' : null; draw(); $('#q')?.focus() },
  item: (v) => { const p = P.get(+v); S.back = scr === 'today' ? 'today' : 'order'; S.it = { id: p.id, sel: defaults(p), q: 1, half: false }; go('item') },
  pick: (v, d) => { S.it.sel[d.g] = v; draw(1) },
  mate: () => { S.it.half = !S.it.half; draw(1) },
  q: (v) => { S.it.q = Math.min(20, Math.max(1, S.it.q + +v)); draw(1) },
  add: () => {
    const p = P.get(S.it.id), k = kitchen(p), mate = P.get(k ? 2003 : p.c === 'Coffee' ? 2056 : 2048)
    put(p.id, chosen(S.it.sel), S.it.q); if (S.it.half) put(mate.id, chosen(defaults(mate)), 1)
    toast(S.it.half ? 'Both are in your order' : 'In your order'); S.it = null; go('order')
  },
  bq: (v, d) => {
    const l = S.bag[d.i]
    if (l.free && v === '1' && l.free > S.pts - held()) { toast('Not enough points'); return }
    l.q += +v; if (l.q < 1) S.bag.splice(d.i, 1)
    draw(1)
  },
  sample: () => { put(2006, ['Iced', 'Less Sugar', 'Regular Milk', 'Less Ice'], 1); put(2056, [], 1); draw() },
  show: (v) => show(v), qr: () => (S.member ? show('qr') : go('join')),
  slot: (v) => { S.slot = v; draw(1); show(null) }, mode: (v) => { S.mode = v; draw(1); show(null) }, pay: (v) => { S.pay = v; draw(1) },
  spend: () => { S.back3 = scr === 'checkout' ? 'checkout' : 'you'; go('points') },
  free: (v) => { put(+v, chosen(defaults(P.get(+v))), 1, PTS[v]); toast(`${P.get(+v).n}, free, is in your order`); if (S.back3 === 'checkout') go('checkout'); else draw(1) },
  bday: () => { S.bday = true; S.pts += 50; S.life += 50; draw(1); toast('50 points added') },
  open: (v) => { S.cur = S.orders.find((o) => o.ref === v); go('track') },
  again: (v) => { const o = S.orders.find((x) => x.ref === v); S.outlet = o.outlet; o.lines.forEach((l) => put(l.id, l.o, l.q)); go('checkout') },
  place: () => {
    if (!S.name) { show('who'); return }
    const no = String(12 + S.orders.length).padStart(3, '0')
    const o = { no, ref: `EE-${S.outlet.toUpperCase()}-1222-${no}`, outlet: S.outlet, step: 0, date: 'Today', total: total(), lines: S.bag, live: true }
    S.pts -= held(); S.bag = []; S.orders.unshift(o); S.cur = o; go('track')
    const t = setInterval(() => {
      o.step++
      if (o.step === 3) { clearInterval(t); if (S.member) { S.pts += earns(o.total); S.life += earns(o.total) } }
      if (['track', 'today', 'you'].includes(scr) && !S.sheet) draw(1)
    }, 6000)
  },
  close: () => show(null),
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]')
  if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b.dataset)
})
document.addEventListener('input', (e) => { if (e.target.id === 'q') { S.q = e.target.value; $('#list').innerHTML = menuList() } })
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.id === 'wf') { S.name = $('#wn').value.trim(); draw(1); show(null); return }
  S.member = true; S.name = 'Nadia'; go('today'); toast('Welcome in')
})
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.sheet) show(null) })
addEventListener('hashchange', route)
route()
}
