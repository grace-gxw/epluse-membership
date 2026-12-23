// Clickable mockup only: everything lives in memory, nothing is sent anywhere.
{
const $ = (s, r = document) => r.querySelector(s)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const rp = (n) => 'Rp ' + n.toLocaleString('id-ID')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const P = new Map(PRODUCTS.map((p) => [p.id, p]))
const NEW = [2102, 2101, 2103, 2104]
const OAT = 9000

// Sample values: distance, queue and points prices do not exist in the data yet.
const DIST = { gmp: '0.8', tri: '2.4', sem: '5.1', moi: '9.7', tng: '21', feb: '24' }
const QUEUE = { gmp: [5, 8], tri: [2, 4], sem: [9, 14], moi: [0, 3], tng: [3, 6], feb: [1, 4] }
const PTS = { 2001: 14, 2002: 18, 2048: 32, 2003: 36, 2006: 38, 2017: 44, 2011: 46, 2018: 60 }
const TIERS = [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]]
const STAMPS = 7

const S = {
  member: true, outlet: 'gmp', fav: ['gmp'], bag: [], pts: 86, life: 412, bday: false, mode: 'take', slot: 'ASAP', pay: 'qris', q: '',
  otab: 0, rtab: 0, sheet: null, sel: null, orders: [
    { no: '009', ref: 'EE-GMP-1218-009', outlet: 'gmp', step: 3, date: '18 Dec', total: 84000, lines: [{ id: 2006, q: 2, o: ['Iced', 'Less Sugar', 'Less Ice', 'Regular Milk'], u: 42000 }] },
    { no: '021', ref: 'EE-TRI-1211-021', outlet: 'tri', step: 3, date: '11 Dec', total: 83000, lines: [{ id: 2017, q: 1, o: ['Hot', 'Regular Sugar', 'Regular Milk'], u: 45000 }, { id: 2048, q: 1, o: [], u: 38000 }] },
  ], cur: null,
}

const I = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', cup: '<path d="M6 8h12l-1.5 12h-9zM5 5h14v3H5zM8 5l1-2h6l1 2"/>', ord: '<path d="M6 4h12v17l-3-2-3 2-3-2-3 2zM9 9h6M9 13h6"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-6 15-6 16 0"/>', qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>',
  bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l2-9h-3M3 11h7v3M17 8l1 6"/>', back: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', min: '<path d="M5 12h14"/>', ck: '<path d="M5 12l5 5 9-10"/>', heart: '<path d="M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/>',
  s: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4"/>', gift: '<path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C8 9 7 4 10 4c2 0 2 5 2 5s0-5 2-5c3 0 2 5-2 5"/>',
  tel: '<path d="M6 3h3l2 5-2 2a11 11 0 005 5l2-2 5 2v3c0 2-2 3-4 3C10 20 4 14 3 7c0-2 1-4 3-4z"/>', bag: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2"/>', pin: '<path d="M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  star: '<path d="M12 4l2.5 5 5.5.8-4 4 1 5.5-5-2.7-5 2.7 1-5.5-4-4 5.5-.8z"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>', seat: '<path d="M6 4v9h11M7 13v7M17 13v7M6 13l1-9"/>',
}
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`
const ph = (p) => `<span class="ph">${p.i ? `<img src="../img/${p.i}" alt="">` : '<span class="dots3"><i></i><i></i><i></i></span>'}</span>`
const top = (t, back) => `<header class="top"><button class="ic" data-a="go" data-v="${back}" aria-label="Back">${ic('back')}</button><h2>${t}</h2></header>`
const out = (id = S.outlet) => OUTLETS.find((o) => o.id === id)

// ---- bag ----
const held = () => S.bag.reduce((n, l) => n + (l.free || 0) * l.q, 0)
const total = () => S.bag.reduce((n, l) => n + l.u * l.q, 0)
const count = () => S.bag.reduce((n, l) => n + l.q, 0)
const earns = (t) => Math.floor(t / 10000)
const groups = (p) => {
  const k = p.k
  if (!k) return []
  const g = []
  if (k.temps === 'both') g.push(['Temperature', ['Iced', 'Hot']])
  if (k.ice && k.temps !== 'hot') g.push(['Ice level', ['Regular Ice', 'Less Ice', 'No Ice']])
  if (k.sugar) g.push(['Sweetness', ['Regular Sugar', 'Less Sugar']])
  if (k.milk) g.push(['Milk', ['Regular Milk', 'Oat Milk']])
  return g
}
const defaults = (p) => Object.fromEntries(groups(p).map(([n, c]) => [n, c[0]]))
const chosen = (sel) => Object.entries(sel).filter(([n]) => !(n === 'Ice level' && sel.Temperature === 'Hot')).map(([, v]) => v)
function put(id, o, q, free) {
  const u = free ? (o.includes('Oat Milk') ? OAT : 0) : P.get(id).p + (o.includes('Oat Milk') ? OAT : 0)
  const same = S.bag.find((l) => l.id === id && !l.free === !free && l.o.join() === o.join())
  if (same) same.q += q; else S.bag.push({ id, o, q, u, free })
}
const line = (l, ctl) => `<div class="ln1">${ph(P.get(l.id))}<span><b>${P.get(l.id).n}</b><span class="mut sm">${l.o.join(', ')}</span></span><span style="text-align:right">${l.free ? `<span class="tag">${l.free * l.q} pts</span>` : rp(l.u * l.q)}${ctl ? '' : `<br><span class="mut sm">x ${l.q}</span>`}</span>${ctl ?? ''}</div>`

// ---- screens ----
const cupsMini = () => `<span class="cp">${CUPS.map(([a, b], i) => `<img src="../img/${i < STAMPS ? b : a}" alt="">`).join('')}</span>`
const SLIDES = [
  { i: '71e816d23343.webp', t: 'Over ice, at the bar', s: 'Freshly pulled, every single cup' },
  { i: '2102.webp', t: 'Coconut Matcha', s: 'New on the menu', id: 2102, dk: 1 },
  { i: '42af753a0b72.webp', t: 'Stay a while', s: 'Coffee first, everything after' },
]
const V = {
  home: () => `
    <div class="hero"><div class="slides" id="slides">${SLIDES.map((s) => `<button class="${s.dk ? 'dk' : ''}" data-a="${s.id ? 'item' : 'go'}" data-v="${s.id || 'menu'}"><img src="../img/${s.i}" alt=""><span><b>${s.t}</b>${s.s}</span></button>`).join('')}</div>
      <div class="pips" id="pips">${SLIDES.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>
    <section class="wel">
      <div class="row sp"><h2 style="font-size:16px;font-weight:600">${S.member ? 'Welcome back, Nadia' : 'Good days start here'}</h2><img class="logo" src="../img/logo.png" alt="E+E Coffee Kitchen"></div>
      ${S.member ? `<div class="stats"><button data-a="go" data-v="rewards">Points<b>${S.pts}</b></button><button data-a="mine">Rewards<b>${S.bday ? 0 : 1}</b></button><button class="ic" data-a="qr" aria-label="Show my member QR">${ic('qr')}</button></div>`
      : `<p class="mut" style="margin:6px 0 12px">Join and get 50 points to start.</p><button class="btn" data-a="go" data-v="join">Log in or join</button>`}
    </section>
    <div class="tiles"><button class="tile" data-a="go" data-v="menu">${ic('cup')}Pickup</button><button class="tile off" data-a="soon">${ic('bike')}Delivery<em>Coming soon</em></button></div>
    <div class="pad" style="padding:14px 16px 24px"><button class="ban" data-a="go" data-v="stamps"><span style="flex:1"><b>Ten cups, the eleventh is on us</b>${cupsMini()}</span>${ic('r')}</button>
    <h2 class="sec" style="margin-left:4px">New this season</h2><div class="hs">${NEW.map((id) => { const p = P.get(id); return `<button class="mini" data-a="item" data-v="${id}">${ph(p)}<b>${p.n}</b><span class="mut sm">${rp(p.p)}</span></button>` }).join('')}</div></div>`,

  menu: () => {
    const [c, m] = QUEUE[S.outlet]
    return `<div class="menu"><div class="mh"><div class="row sp"><h2>Pickup</h2><button class="ic" data-a="find" aria-label="Search the menu">${ic('s')}</button></div>
      <button class="store" data-a="go" data-v="stores">${ic('pin')}${out().n}, ${out().s}<span class="mut sm">${DIST[S.outlet]} km</span>${ic('r')}</button>
      <div class="wait"><i></i><span>${c ? `Preparing <b>${c}</b> cups, about <b>${m}</b> minutes` : `No queue, about <b>${m}</b> minutes`}</span></div>
      <div id="sbox"></div></div>
      <div class="split"><nav class="rail" id="rail" aria-label="Menu categories">${['For you', ...CATS].map((n, i) => `<button class="${i ? '' : 'on'}" data-a="cat" data-v="${i}">${n}</button>`).join('')}</nav><div class="list" id="list">${menuList()}</div></div></div>`
  },

  stores: () => top('Select your pickup store', 'menu') + `<div class="pad">${OUTLETS.map((o) => `<div class="ord row" style="${o.id === S.outlet ? 'border-color:var(--ink)' : ''}"><button style="flex:1;min-height:60px" data-a="store" data-v="${o.id}"><b style="font-weight:600">${o.n}</b><br><span class="mut sm">${o.s}, ${o.city}</span><br><span class="sm">${DIST[o.id]} km · about ${QUEUE[o.id][1]} minutes</span></button><button class="ic" data-a="fav" data-v="${o.id}" aria-pressed="${S.fav.includes(o.id)}" aria-label="Favourite ${o.n}" style="color:var(--brown)">${S.fav.includes(o.id) ? ic('heart').replace('class="i"', 'class="i" style="fill:currentColor"') : ic('heart')}</button></div>`).join('')}</div>`,

  checkout: () => {
    if (!S.bag.length) return top('Your order', 'menu') + `<div class="pad empty"><p class="big">Your bag is empty</p><p class="mut" style="margin:10px 0 20px">Add a drink to see this screen filled in.</p><button class="btn" data-a="sample">Add a sample order</button></div>`
    const t = total(), m = QUEUE[S.outlet], h = held()
    return top('Your order', 'menu') + `<div class="pad"><button class="link" data-a="go" data-v="stores"><span>${ic('pin')}<span><b style="font-weight:600">${out().n}</b><br><span class="mut sm">${out().s}, ${out().city} · ${DIST[S.outlet]} km</span></span></span>${ic('r')}</button>
      <button class="link" data-a="time"><span>${ic('clock')}<span><b style="font-weight:600">Pickup time</b><br><span class="mut sm">${S.slot === 'ASAP' ? `As soon as possible, about ${m[1]} minutes` : 'Today at ' + S.slot}</span></span></span>${ic('r')}</button>
      <div class="two" style="margin-top:14px">${[['dine', 'Dine in', 'seat'], ['take', 'Take away', 'bag']].map(([v, n, i]) => `<button class="opt c ${S.mode === v ? 'on' : ''}" aria-pressed="${S.mode === v}" data-a="mode" data-v="${v}">${ic(i)}${n}</button>`).join('')}</div>
      <h3 class="sec" style="margin-bottom:0">Order summary</h3>${S.bag.map((l) => line(l)).join('')}
      ${S.member ? `<button class="link" data-a="redeem"><span>${ic('gift')}Use points for a free item</span><span class="tag">${S.pts - h} pts ${ic('r')}</span></button>` : `<button class="link" data-a="go" data-v="join"><span>${ic('gift')}Log in to earn ${earns(t)} points</span>${ic('r')}</button>`}
      <h3 class="sec">Payment method</h3><div class="stack">${[['qris', 'QRIS, e-wallet, bank transfer', 'Pay now through Midtrans'], ['counter', 'Pay at pickup', 'Pay at the counter when you collect']].map(([v, n, d]) => `<button class="opt ${S.pay === v ? 'on' : ''}" aria-pressed="${S.pay === v}" data-a="pay" data-v="${v}"><span style="flex:1"><b style="font-weight:500">${n}</b><br><span class="mut sm">${d}</span></span>${S.pay === v ? ic('ck') : ''}</button>`).join('')}</div>
      <h3 class="sec">Payment details</h3><div class="sums"><div><span>Subtotal</span><span>${rp(t)}</span></div>${h ? `<div><span>Free items</span><span>${h} pts</span></div>` : ''}<div><span>Service fee</span><span>None</span></div><div class="t"><span>Total</span><span class="big">${rp(t)}</span></div></div>
      ${S.member ? `<p class="mut sm" style="text-align:right">Earns ${earns(t)} points when you collect</p>` : ''}</div>
      <div class="pay"><button class="btn" data-a="place">${S.pay === 'qris' && t ? 'Pay ' + rp(t) : 'Place order'}</button></div>`
  },

  track: () => {
    const o = S.cur || S.orders[0], n = o.step
    const msg = [`We have your order. About ${QUEUE[o.outlet][1]} minutes.`, `Being made now. About ${Math.max(2, QUEUE[o.outlet][1] - 3)} minutes left.`, 'Ready. Show this number at the counter.', S.member ? `Enjoy. You earned ${earns(o.total)} points.` : 'Enjoy your order.'][n]
    return top('Order details', 'orders') + `<section class="pn-top"><p>Pickup number</p><p class="no">${o.no}</p><p>${msg}</p>
      <div class="steps">${[['Ordered', 'ord'], ['Preparing', 'cup'], ['Collection', 'bag'], ['Completed', 'ck']].map(([t, i], k) => `<div class="${k <= n ? 'dn' : ''} ${k === n ? 'now' : ''}"><span>${ic(i)}</span>${t}</div>`).join('')}</div></section>
      <div class="pad"><div class="link"><span>${ic('pin')}<span><b style="font-weight:600">${out(o.outlet).n}</b><br><span class="mut sm">${out(o.outlet).s}</span></span></span><button class="ic" data-a="tel" aria-label="Call the outlet">${ic('tel')}</button></div>
      ${o.lines.map((l) => line(l)).join('')}<div class="sums" style="margin-top:12px"><div class="t" style="border:0;margin:0"><span>Total</span><span class="big">${rp(o.total)}</span></div><div class="mut sm"><span>Order reference</span><span>${o.ref}</span></div></div>
      ${n === 3 ? `<button class="btn" style="margin-top:18px" data-a="again" data-v="${o.ref}">Order this again</button>` : ''}</div>`
  },

  orders: () => {
    const L = S.orders.filter((o) => (S.member || o.live) && (o.step === 3) === !!S.otab)
    return `<div class="mh" style="padding:22px 20px 6px"><h2>Orders</h2></div><div class="pad"><div class="tabs2">${['In progress', 'Completed'].map((t, i) => `<button class="${S.otab === i ? 'on' : ''}" aria-pressed="${S.otab === i}" data-a="otab" data-v="${i}">${t}</button>`).join('')}</div>
      ${L.map((o) => `<article class="ord"><button style="width:100%" data-a="open" data-v="${o.ref}"><span class="row sp"><b style="font-weight:600">${out(o.outlet).n}</b><span class="tag">${['Ordered', 'Preparing', 'Ready to collect', 'Completed'][o.step]}</span></span><span class="mut sm">${o.date} · No. ${o.no}</span><span class="row" style="margin-top:10px">${o.lines.slice(0, 3).map((l) => `<span style="width:52px;height:60px;display:grid">${ph(P.get(l.id))}</span>`).join('')}<span style="flex:1;text-align:right">${rp(o.total)}<br><span class="mut sm">${o.lines.reduce((n, l) => n + l.q, 0)} items</span></span></span></button>${o.step === 3 ? `<button class="btn ln" style="min-height:44px;margin-top:12px" data-a="again" data-v="${o.ref}">Order again</button>` : ''}</article>`).join('') || `<div class="empty"><p class="big">Nothing brewing yet</p><p class="mut" style="margin:10px 0 20px">Your next order shows its progress here.</p><button class="btn" data-a="go" data-v="menu">Start an order</button></div>`}</div>`
  },

  me: () => {
    if (!S.member) return V.join()
    const i = TIERS.findLastIndex((t) => S.life >= t[1]), nx = TIERS[i + 1]
    return `<div class="pad" style="padding-top:18px"><div class="row sp"><span style="font-weight:600;font-size:17px">Nadia</span><span class="row" style="gap:0"><button class="ic" data-a="note" aria-label="Notifications">${ic('bell')}</button><button class="ic" data-a="qr" aria-label="Show my member QR">${ic('qr')}</button></span></div>
      <button class="tier" data-a="go" data-v="tiers" style="margin-top:8px"><b>${TIERS[i][0]}</b><span class="sm">${nx ? `${nx[1] - S.life} more points to ${nx[0]}` : 'Top tier'}</span><span class="trk" style="display:block"><i style="width:${nx ? ((S.life - TIERS[i][1]) / (nx[1] - TIERS[i][1])) * 100 : 100}%"></i></span><span class="row sp sm"><span>${S.life} lifetime points</span><span class="row" style="gap:2px">View my tier ${ic('r')}</span></span></button>
      <h2 class="sec">My account</h2><div class="acc"><button data-a="go" data-v="rewards"><span>Points ${ic('star')}</span><b class="big">${S.pts}</b></button><button data-a="mine"><span>Rewards ${ic('gift')}</span><b class="big">${S.bday ? 0 : 1}</b></button></div>
      <button class="ban" style="margin:14px 0 8px" data-a="go" data-v="stamps"><span style="flex:1"><b>${10 - STAMPS} stamps to a free drink</b>${cupsMini()}</span>${ic('r')}</button>
      ${[['Points history', 'hist'], ['Profile and birthday', 'soon2'], ['Help and FAQ', 'soon2']].map(([t, a]) => `<button class="link" data-a="${a}">${t}${ic('r')}</button>`).join('')}</div>`
  },

  rewards: () => {
    const av = S.pts - held()
    return top('Rewards', 'me') + `<div class="pad"><div class="row sp" style="padding:8px 0 10px"><span>Your points<br><span class="mut sm">14 expire on 30 January</span></span><b class="big" style="font-size:52px">${av}</b></div>
      <div class="tabs2">${['Points store', 'My rewards'].map((t, i) => `<button class="${S.rtab === i ? 'on' : ''}" aria-pressed="${S.rtab === i}" data-a="rtab" data-v="${i}">${t}</button>`).join('')}</div>
      ${S.rtab ? `<article class="ord"><b class="big" style="font-size:26px">Birthday treat</b><p class="mut" style="margin:6px 0 12px">50 points, once a year, in your birthday month.</p><button class="btn" data-a="bday" ${S.bday ? 'disabled' : ''}>${S.bday ? 'Claimed' : 'Claim 50 points'}</button></article><article class="ord"><b class="big" style="font-size:26px">Free drink</b><p class="mut" style="margin:6px 0 12px">${10 - STAMPS} more stamps, then claim it at the counter.</p><button class="btn ln" data-a="go" data-v="stamps">See my stamp card</button></article>`
      : `<div class="gr" style="margin-top:16px">${Object.entries(PTS).map(([id, c]) => `<div>${ph(P.get(+id))}<b>${P.get(+id).n}</b><button class="btn" data-a="free" data-v="${id}" ${c > av ? 'disabled' : ''}>${c > av ? `${c - av} more points` : `Redeem for ${c}`}</button></div>`).join('')}</div>`}</div>`
  },

  tiers: () => {
    const i = TIERS.findLastIndex((t) => S.life >= t[1])
    return top('My tier', 'me') + `<div class="pad"><p class="big" style="font-size:44px;margin:12px 0 6px">${TIERS[i][0]}</p><p class="mut">Tiers count every point you have ever earned, so yours never goes down.</p>
      <h3 class="sec">What members get</h3><table><thead><tr><th></th>${TIERS.map(([n, a]) => `<th>${n}<br><span class="mut" style="font-weight:400">${a}</span></th>`).join('')}</tr></thead><tbody>${['Order ahead', 'Points on every order', 'Stamp card', 'Birthday points'].map((b) => `<tr><td>${b}</td>${TIERS.map(() => `<td>${ic('ck')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  },

  stamps: () => top('Stamp card', S.member ? 'me' : 'home') + `<div class="pad"><p class="big" style="font-size:40px;margin-top:12px">${STAMPS} of 10</p><p class="mut" style="margin-top:6px">Buy ten cups at the counter and the next one is free.</p>
      <div class="cups">${CUPS.map(([a, b], i) => `<div><img src="../img/${i < STAMPS ? b : a}" alt="">${i + 1}</div>`).join('')}</div>
      <button class="btn" data-a="qr">${ic('qr')}Show my code at the counter</button><h3 class="sec">How it works</h3><p>Staff scan your code and add one stamp for each drink on the receipt. Online orders earn points, not stamps.</p></div>`,

  join: () => top('Log in or join', 'home') + `<form class="pad" id="jf"><p class="big" style="font-size:40px;margin:16px 0 8px">Good days start here</p><p class="mut" style="margin-bottom:22px">Your phone number is your membership.</p>
      <label>Phone number<input class="inp" id="tel" type="tel" inputmode="tel" placeholder="0812 555 0123" autocomplete="off"></label>
      <button class="btn" style="margin-top:16px">Send me a code</button><p class="mut sm" style="margin-top:12px">Mockup: no code is sent, you go straight in.</p></form>`,
}

function menuList() {
  const q = S.q.trim().toLowerCase()
  const row = (p) => `<button class="it" data-a="item" data-v="${p.id}">${ph(p)}<span><b>${p.n}</b>${NEW.includes(p.id) ? '<span class="tag">New</span>' : ''}<p>${esc(p.d ?? '')}</p><span class="row sp">${rp(p.p)}<span class="pl">${ic('plus')}</span></span></span></button>`
  if (q) {
    const f = PRODUCTS.filter((p) => p.n.toLowerCase().includes(q))
    return `<h3>${f.length ? 'Results' : 'Nothing by that name'}</h3>` + f.map(row).join('')
  }
  const feat = (t, s, ids) => `<div class="feat"><b style="font:600 22px/1.1 var(--disp)">${t}</b><p class="sm">${s}</p><div class="g">${ids.map((id) => `<button data-a="item" data-v="${id}">${ph(P.get(id))}<span>${P.get(id).n}<br><span class="mut">${rp(P.get(id).p)}</span></span></button>`).join('')}</div></div>`
  return `<section data-s="0">${feat('New this season', 'Four new cups on the bar.', NEW)}${feat('Goes well together', 'A coffee and something from the kitchen.', [2006, 2056])}</section>`
    + CATS.map((c, i) => `<section data-s="${i + 1}"><h3>${c}</h3>${PRODUCTS.filter((p) => p.c === c).sort((a, b) => !a.i - !b.i).map(row).join('')}</section>`).join('')
}

// ---- sheets ----
const sheet = (t, body, ft) => `<div class="bd" data-a="close"></div><section class="sh" role="dialog" aria-modal="true" aria-label="${t}"><div class="hd">${t}<button class="ic" data-a="close" aria-label="Close">${ic('x')}</button></div><div class="bdy">${body}</div>${ft ? `<div class="ft">${ft}</div>` : ''}</section>`
const H = {
  item: () => {
    const { id, sel, q } = S.sel, p = P.get(id), o = chosen(sel), u = p.p + (o.includes('Oat Milk') ? OAT : 0)
    return `<div class="bd" data-a="close"></div><section class="sh" role="dialog" aria-modal="true" aria-label="${p.n}"><div class="bdy" style="padding:0"><div class="pimg"><button class="ic" data-a="close" aria-label="Close">${ic('x')}</button>${p.i ? `<img src="../img/${p.i}" alt="${p.n}">` : '<span class="dots3" style="scale:3"><i></i><i></i><i></i></span>'}</div>
      <div style="padding:0 20px 20px"><h2 class="pn">${p.n}</h2><p class="mut">${esc(p.d ?? '')}</p>
      ${groups(p).map(([n, c]) => `<fieldset><legend>${n}</legend><div class="seg">${c.map((v) => `<button class="${sel[n] === v && !(n === 'Ice level' && sel.Temperature === 'Hot') ? 'on' : ''}" aria-pressed="${sel[n] === v}" ${n === 'Ice level' && sel.Temperature === 'Hot' ? 'disabled' : ''} data-a="pick" data-g="${n}" data-v="${v}">${v.replace(/ (Ice|Sugar|Milk)$/, '')}${v === 'Oat Milk' ? '<br><span class="sm">+' + rp(OAT) + '</span>' : ''}</button>`).join('')}</div></fieldset>`).join('')}</div></div>
      <div class="ft"><div class="row sp"><span><b class="big">${rp(u * q)}</b><br><span class="mut sm">${o.join(', ')}</span></span><span class="qty"><button data-a="q" data-v="-1" aria-label="One less">${ic('min')}</button><b>${q}</b><button data-a="q" data-v="1" aria-label="One more">${ic('plus')}</button></span></div><button class="btn" style="margin-top:10px" data-a="add">Add to bag</button></div></section>`
  },
  bag: () => sheet('Your bag', S.bag.map((l, i) => line(l, `<span></span><span></span><span class="qty"><button data-a="bq" data-i="${i}" data-v="-1" aria-label="One less">${ic('min')}</button><b>${l.q}</b><button data-a="bq" data-i="${i}" data-v="1" aria-label="One more">${ic('plus')}</button></span>`)).join(''), `<div class="row sp" style="margin-bottom:10px"><span>Total</span><b class="big">${rp(total())}</b></div><button class="btn" data-a="go" data-v="checkout">Check out</button>`),
  time: () => sheet('Pickup time', `<div class="stack">${['ASAP', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30'].map((t) => `<button class="opt ${S.slot === t ? 'on' : ''}" data-a="slot" data-v="${t}"><span style="flex:1">${t === 'ASAP' ? 'As soon as possible' : 'Today at ' + t}</span>${S.slot === t ? ic('ck') : ''}</button>`).join('')}</div>`),
  redeem: () => { const av = S.pts - held(); return sheet('Use points', `<p class="mut">You have ${av} points.</p>` + Object.entries(PTS).map(([id, c]) => `<div class="ln1">${ph(P.get(+id))}<span><b>${P.get(+id).n}</b><span class="mut sm">${c} points</span></span><button class="btn" style="width:auto;min-height:44px" data-a="free" data-v="${id}" ${c > av ? 'disabled' : ''}>Add</button></div>`).join('')) },
  qr: () => { const q = qrcode(0, 'M'); q.addData('EE-MOCKUP'); q.make(); return sheet('My member code', `<p class="mut" style="text-align:center">Show this at the counter to collect points and stamps.</p><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 0, scalable: true })}</div><p style="text-align:center" class="big">Nadia</p><p style="text-align:center" class="mut">Sample member</p>`) },
  hist: () => sheet('Points history', [['18 Dec', 'Order at E+E GMP', '+8'], ['11 Dec', 'Order at E+E Trisakti', '+8'], ['2 Dec', 'Redeemed Latte', '-36'], ['22 Nov', 'Receipt at E+E GMP', '+56'], ['1 Nov', 'Welcome points', '+50']].map(([d, t, n]) => `<div class="link"><span><span>${t}<br><span class="mut sm">${d}</span></span></span><b>${n}</b></div>`).join('')),
  paid: () => `<div class="bd"></div><section class="sh" role="dialog" aria-modal="true" aria-label="Order placed" style="bottom:36%;left:44px;right:44px;border-radius:16px;padding:32px 20px;text-align:center"><span style="width:56px;height:56px;border-radius:50%;background:var(--ok);color:#fff;display:grid;place-items:center;margin:0 auto 14px">${ic('ck')}</span><b class="big" style="font-size:28px">${S.pay === 'qris' ? 'Payment received' : 'Order placed'}</b><p class="mut" style="margin-top:6px">We are getting it ready.</p></section>`,
}

// ---- notes beside the phone ----
const N = {
  home: ['Beranda', 'Foto promo besar di atas, kartu sapaan berisi poin, voucher, dan QR, lalu dua tombol besar Pickup dan Delivery.', 'Susunannya sama. Beranda panjang yang sekarang menjadi satu layar, dan pesan cukup satu ketukan. Delivery ditandai “Coming soon” karena belum ada di sistem.'],
  menu: ['Menu', 'Store dan estimasi tunggu di atas, kategori di sisi kiri, produk di kanan. Keduanya bergulir terpisah.', 'Susunannya sama, dengan menu dan harga e+e. Bar bag muncul setelah ada isi. Jumlah antrean masih contoh, nanti dihitung dari pesanan yang aktif.'],
  stores: ['Pilih store', 'Daftar store dengan jarak dan store favorit.', 'Enam outlet e+e. Pilihan store pindah dari beranda ke alur pesan. Jarak masih contoh, karena butuh koordinat outlet dan izin lokasi.'],
  checkout: ['Checkout', 'Satu layar: store, waktu ambil, Dine in atau Take out, ringkasan, voucher, rincian, lalu tombol bayar.', 'Urutannya sama. Baris voucher menjadi “Use points for a free item”, karena aturan e+e tidak memakai potongan harga. Dine in / Take away adalah kolom baru.'],
  track: ['Lacak pesanan', 'Nomor ambil besar, estimasi, dan empat tahap: Ordered, Preparing, Collection, Completed.', 'Sama. Nomornya diambil dari tiga angka akhir referensi pesanan e+e. Di mockup ini, status pesanan baru maju sendiri tiap 6 detik.'],
  orders: ['Pesanan', 'Tab tersendiri di navigasi bawah.', 'Menggantikan tab Bag. Pesanan berjalan dan selesai dipisah, dengan “Order again”. Susunan daftarnya usulan saya, karena layar ini tidak terlihat di materi publik.'],
  me: ['Akun', 'Kartu tier dengan garis progres, lalu poin dan voucher, banner, dan FAQ.', 'Susunannya sama. Kartu stamp e+e menempati posisi banner, jadi tab Card tidak diperlukan lagi.'],
  rewards: ['Rewards', 'Tea Leaves ditukar menjadi voucher di Rewards Store, lalu dipakai saat checkout.', 'Poin ditukar langsung menjadi item gratis di bag, sesuai aturan e+e. Harga poin masih contoh sampai biaya bahan diisi.'],
  tiers: ['Tier', 'Empat tier berdasarkan jumlah cup. Tier lebih tinggi mendapat voucher dan promo Members’ Day.', 'Empat tier e+e berdasarkan poin. Keuntungannya masih sama di semua tier, karena aturan sekarang menjadikan tier hanya label.'],
  stamps: ['Kartu stamp', 'Kampanye stamp muncul sebagai banner di beranda, menu, dan akun.', 'Aturan 10 cup gratis 1 dan gambar cangkir e+e tetap dipakai.'],
  join: ['Masuk', 'Akun memakai nomor telepon.', 'Sama seperti alur e+e sekarang: nomor HP lalu kode OTP.'],
}
const JUMP = ['home', 'menu', 'stores', 'checkout', 'track', 'orders', 'me', 'rewards', 'tiers', 'stamps']

// ---- render ----
let scr = 'home', hero = 0
const TAB = { home: 'home', stamps: 'me', menu: 'menu', orders: 'orders', me: 'me', join: 'me' }
function draw(keep) {
  if (!S.member && ['rewards', 'tiers', 'stamps'].includes(scr)) scr = 'join'
  const v = $('#view'), y = keep ? v.scrollTop : 0
  v.innerHTML = V[scr]()
  v.scrollTop = y
  $('#tabs').innerHTML = ['home', 'menu', 'orders', 'me'].includes(scr) ? [['home', 'Home', 'home'], ['menu', 'Menu', 'cup'], ['orders', 'Orders', 'ord'], ['me', 'Me', 'me']].map(([k, t, i]) => `<button class="${TAB[scr] === k ? 'on' : ''}" ${TAB[scr] === k ? 'aria-current="page"' : ''} data-a="go" data-v="${k}">${ic(i)}${t}</button>`).join('') : ''
  bar()
  $('#jump').innerHTML = JUMP.map((k) => `<button class="${k === scr ? 'on' : ''}" data-a="go" data-v="${k}">${N[k][0]}</button>`).join('')
  $('#asMember').className = S.member ? 'on' : ''; $('#asGuest').className = S.member ? '' : 'on'
  const n = N[scr === 'me' && !S.member ? 'join' : scr]
  $('#notes').innerHTML = `<h2>${n[0]}</h2><section><h3>Di Chagee</h3><p>${n[1]}</p></section><section><h3>Di mockup e+e</h3><p>${n[2]}</p></section>`
  if (scr === 'menu') spy()
  if (scr === 'home') $('#slides').addEventListener('scroll', (e) => { hero = Math.round(e.target.scrollLeft / e.target.clientWidth); [...$('#pips').children].forEach((d, i) => { d.className = i === hero ? 'on' : '' }) }, { passive: true })
}
function bar() {
  $('#bar').innerHTML = scr === 'menu' && S.bag.length ? `<div class="cart"><button data-a="bag" aria-label="Open bag, ${count()} items">${ic('bag')}<span class="n">${count()}</span><b>${rp(total())}</b></button><button data-a="go" data-v="checkout">Check out</button></div>` : ''
}
let lastFocus = null
function show(name) {
  const was = S.sheet, y = $('#sheet .bdy')?.scrollTop ?? 0
  if (name && !was) lastFocus = document.activeElement
  S.sheet = name
  $('#sheet').innerHTML = name ? H[name]() : ''
  if (name && name === was) { $('#sheet .sh').style.animation = 'none'; const b = $('#sheet .bdy'); if (b) b.scrollTop = y }
  else if (name) $('#sheet button')?.focus({ preventScroll: true })
  else if (was && lastFocus?.isConnected) lastFocus.focus({ preventScroll: true })
}
function spy() {
  const l = $('#list')
  l.addEventListener('scroll', () => {
    if (S.q) return
    let on = 0
    for (const s of l.querySelectorAll('section')) if (s.offsetTop <= l.scrollTop + 60) on = +s.dataset.s
    if (l.scrollTop + l.clientHeight >= l.scrollHeight - 2) on = CATS.length
    ;[...$('#rail').children].forEach((b, i) => { b.className = i === on ? 'on' : '' })
  }, { passive: true })
}
let tt
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = '' }, 1900) }
const go = (n) => { show(null); if (location.hash.slice(1) === n) { scr = n; draw() } else location.hash = n }
const route = () => { const h = location.hash.slice(1); scr = V[h] ? h : 'home'; show(null); S.q = ''; draw() }

const A = {
  go: (v) => go(v),
  as: (v) => { S.member = v === '1'; S.bag = S.bag.filter((l) => S.member || !l.free); draw() },
  soon: () => toast('Delivery is not available yet'), soon2: () => toast('Not part of this mockup'), tel: () => toast('Calls the outlet'), note: () => toast('No new notifications'),
  store: (v) => { S.outlet = v; go(S.bag.length && S.from === 'checkout' ? 'checkout' : 'menu') },
  fav: (v) => { S.fav = S.fav.includes(v) ? S.fav.filter((x) => x !== v) : [...S.fav, v]; draw(1) },
  cat: (v) => { S.q = ''; const s = $(`#list section[data-s="${v}"]`); if (s) $('#list').scrollTo({ top: s.offsetTop, behavior: still.matches ? 'auto' : 'smooth' }) },
  find: () => {
    const b = $('#sbox')
    if (b.innerHTML.trim()) { b.innerHTML = ''; S.q = ''; $('#list').innerHTML = menuList(); return }
    b.innerHTML = '<input class="srch" id="q" type="search" placeholder="Latte, matcha, fries" aria-label="Search the menu" style="margin-top:10px">'
    $('#q').focus()
  },
  item: (v) => { const p = P.get(+v); S.sel = { id: p.id, sel: defaults(p), q: 1 }; show('item') },
  pick: (v, d) => { S.sel.sel[d.g] = v; show('item') },
  q: (v) => { S.sel.q = Math.min(20, Math.max(1, S.sel.q + +v)); show('item') },
  add: () => { put(S.sel.id, chosen(S.sel.sel), S.sel.q); show(null); if (scr === 'menu') bar(); else go('menu'); toast('Added to your bag') },
  bag: () => show('bag'),
  bq: (v, d) => {
    const l = S.bag[d.i]
    if (l.free && v === '1' && l.free > S.pts - held()) { toast('Not enough points'); return }
    l.q += +v; if (l.q < 1) S.bag.splice(d.i, 1)
    bar(); show(S.bag.length ? 'bag' : null)
  },
  sample: () => { put(2006, ['Iced', 'Less Ice', 'Less Sugar', 'Regular Milk'], 1); put(2056, [], 1); draw() },
  time: () => show('time'), slot: (v) => { S.slot = v; show(null); draw(1) }, mode: (v) => { S.mode = v; draw(1) }, pay: (v) => { S.pay = v; draw(1) },
  redeem: () => show('redeem'), qr: () => (S.member ? show('qr') : go('join')), hist: () => show('hist'),
  free: (v) => { put(+v, chosen(defaults(P.get(+v))), 1, PTS[v]); if (scr === 'checkout') show(null); draw(1); toast(`${P.get(+v).n} is in your bag, free`) },
  bday: () => { S.bday = true; S.pts += 50; S.life += 50; draw(1); toast('50 points added') },
  mine: () => { S.rtab = 1; go('rewards') }, rtab: (v) => { S.rtab = +v; draw(1) }, otab: (v) => { S.otab = +v; draw(1) },
  open: (v) => { S.cur = S.orders.find((o) => o.ref === v); go('track') },
  again: (v) => { const o = S.orders.find((x) => x.ref === v); S.outlet = o.outlet; o.lines.forEach((l) => put(l.id, l.o, l.q)); go('checkout') },
  place: () => {
    const no = String(14 + S.orders.length - 2).padStart(3, '0')
    const o = { no, ref: `EE-${S.outlet.toUpperCase()}-1222-${no}`, outlet: S.outlet, step: 0, date: 'Today', total: total(), lines: S.bag, live: true }
    S.pts -= held(); S.bag = []; S.orders.unshift(o); S.cur = o; S.otab = 0; show('paid')
    setTimeout(() => go('track'), 1400)
    const t = setInterval(() => {
      o.step++
      if (o.step === 3) { clearInterval(t); if (S.member) { S.pts += earns(o.total); S.life += earns(o.total) } }
      if (scr === 'track' || scr === 'orders') draw(1)
    }, 6000)
  },
  close: () => show(null),
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]')
  if (!b || b.disabled) return
  if (b.dataset.v === 'stores') S.from = scr
  A[b.dataset.a](b.dataset.v, b.dataset)
})
document.addEventListener('input', (e) => { if (e.target.id === 'q') { S.q = e.target.value; $('#list').innerHTML = menuList(); $('#list').scrollTop = 0 } })
document.addEventListener('submit', (e) => { e.preventDefault(); S.member = true; go('home'); toast('Welcome in') })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.sheet && S.sheet !== 'paid') show(null) })
addEventListener('hashchange', route)
setInterval(() => { const s = $('#slides'); if (s && !still.matches && !S.sheet && !s.matches(':hover') && !s.contains(document.activeElement)) s.scrollTo({ left: ((hero + 1) % SLIDES.length) * s.clientWidth, behavior: 'smooth' }) }, 5000)
route()
}
