// Clickable mockup only: everything lives in memory, nothing is sent anywhere. All numbers and people are samples.
{
const $ = (s, r = document) => r.querySelector(s)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const rp = (n) => 'Rp\u00a0' + Math.round(n).toLocaleString('id-ID')
const sum = (a) => a.reduce((x, y) => x + y, 0)
const TODAY = '2026-12-28', NOW = 14 * 60 + 12
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`
const day = (s, o = { day: 'numeric', month: 'short' }) => new Date(s + 'T00:00').toLocaleDateString('id-ID', o)
PRODUCTS.push({ id: 2027, n: 'Oat Milk (Additional)', c: 'Non Coffee', p: 9000, d: 'Add oat milk to your drink for a plant-based cup.', i: null, k: null })
const P = new Map(PRODUCTS.map((p) => [p.id, p]))
const OAT = 9000, DIVISOR = 300
const live = () => PRODUCTS.filter((p) => !p.arch)
const O = (id) => OUTLETS.find((o) => o.id === id)
const S = { role: 'staff', outlet: 'gmp', otab: 0, mtab: 0, member: null, drinks: 1, q: '', cat: '', st: '', set: 0, rout: '', range: 30, form: null, item: null, cats: null, sel: new Set() }

// ---- promotions: one offer per order, the largest saving wins (same rule as the app) ----
const PROMOS = [
  { id: 1, n: 'Diskon 20% semua menu', type: 'pct', val: 20, ids: [], from: '2026-12-23', to: '2027-01-10', outlet: '', img: 'img/promo-christmas.webp', on: true, app: true, web: true },
  { id: 2, n: 'Matcha Series: beli 2 gratis 1', type: 'bxgy', buy: 2, get: 1, ids: [2017, 2018, 2102], from: '2026-12-23', to: '2026-12-31', outlet: '', img: 'img/promo-matcha.webp', on: true, app: true, web: true },
  { id: 3, n: 'Taro Series: cup kedua 50%', type: 'second', val: 50, ids: [2103, 2015], from: '2027-01-01', to: '2027-01-10', outlet: '', img: 'img/promo-new-year.webp', on: true, app: true, web: true },
]
const TYPES = { pct: 'Diskon persen', bxgy: 'Beli X gratis Y', second: 'Cup kedua diskon', member: 'Harga khusus member' }
const what = (p) => (p.ids.length ? p.ids.map((i) => esc(P.get(i).n)).join(', ') : 'semua menu')
const rule = (p) => ({ pct: `Diskon ${p.val}% untuk ${what(p)}.`, bxgy: `Beli ${p.buy} gratis ${p.get} untuk ${what(p)}. Yang gratis adalah yang termurah.`, second: `Cup kedua diskon ${p.val}% untuk ${what(p)}. Berlaku pada yang termurah.`, member: `Potongan ${rp(p.val || 0)} per item untuk member: ${what(p)}.` })[p.type]
const state = (p) => (!p.on ? ['Dijeda', ''] : TODAY < p.from ? ['Terjadwal', ''] : TODAY > p.to ? ['Selesai', ''] : ['Berjalan', 'ok'])
const cut = (p, lines) => {
  const u = lines.filter((l) => !l.free && (!p.ids.length || p.ids.includes(l.id))).flatMap((l) => Array(l.q).fill(P.get(l.id).p)).sort((a, b) => a - b)
  if (p.type === 'pct') return sum(lines.filter((l) => !l.free && (!p.ids.length || p.ids.includes(l.id))).map(amount)) * p.val / 100
  if (p.type === 'bxgy') return sum(u.slice(0, Math.floor(u.length / (p.buy + p.get)) * p.get))
  return p.type === 'second' ? sum(u.slice(0, Math.floor(u.length / 2))) * p.val / 100 : u.length * p.val
}
const amount = (l) => ((l.free ? 0 : P.get(l.id).p) + (l.o?.includes('Oat Milk') ? OAT : 0)) * l.q
const best = (lines, outlet) => PROMOS.filter((p) => state(p)[0] === 'Berjalan' && (!p.outlet || p.outlet === outlet)).map((p) => ({ n: p.n, amt: cut(p, lines) })).filter((x) => x.amt > 0).sort((a, b) => b.amt - a.amt)[0]

// ---- orders ----
const L = (id, q = 1, o = '', free) => ({ id, q, o, free })
const FLOW = ['received', 'confirmed', 'preparing', 'ready']
const COLS = { received: 'Baru', confirmed: 'Diterima', preparing: 'Disiapkan', ready: 'Siap diambil' }
const NEXT = { received: 'Terima', confirmed: 'Mulai siapkan', preparing: 'Siap diambil', ready: 'Sudah diambil' }
const order = (outlet, no, st, ago, name, tel, pay, pick, lines, note) => {
  const off = best(lines, outlet)
  return { id: outlet + no, no, outlet, st, at: NOW - ago, name, tel, pay, paid: pay === 'online', pick, lines, note, off, total: sum(lines.map(amount)) - (off?.amt || 0) }
}
const ORDERS = [
  order('gmp', '021', 'received', 1, 'Raka', '0812 555 0148', 'online', '', [L(2017, 1, 'Iced, Oat Milk'), L(2018, 1, 'Less Ice'), L(2102, 1, 'Less Sugar')]),
  order('gmp', '020', 'received', 4, 'Sinta', '0813 555 0117', 'counter', '14.45', [L(2003, 1, 'Hot, Less Sugar'), L(2056)]),
  order('gmp', '019', 'confirmed', 6, 'Dewi', '0857 555 0163', 'online', '', [L(2006, 2, 'Iced, Less Sugar')], 'Yang satu tanpa es, ya.'),
  order('gmp', '018', 'preparing', 9, 'Bimo', '0821 555 0129', 'online', '', [L(2055), L(2022, 1, 'Less Ice')]),
  order('gmp', '017', 'preparing', 11, 'Nadia', '0812 555 0123', 'online', '14.15', [L(2017, 1, 'Hot'), L(2001, 1, '', 14)]),
  order('gmp', '016', 'ready', 16, 'Yusuf', '0878 555 0150', 'counter', '', [L(2002, 1, 'Iced')]),
  order('gmp', '015', 'ready', 19, 'Maya', '0811 555 0136', 'online', '14.00', [L(2101, 1, 'No Ice'), L(2048)]),
  order('gmp', '014', 'completed', 41, 'Arif', '0819 555 0171', 'online', '', [L(2005, 1, 'Hot')]),
  order('gmp', '013', 'cancelled', 58, 'Lina', '0812 555 0199', 'online', '', [L(2050), L(2024)]),
  order('gmp', '012', 'completed', 73, 'Tio', '0856 555 0104', 'counter', '13.00', [L(2012), L(2054)]),
  order('tri', '009', 'received', 2, 'Putri', '0813 555 0182', 'online', '', [L(2104, 2)]),
  order('tri', '008', 'preparing', 8, 'Galih', '0822 555 0145', 'online', '', [L(2004, 1, 'Hot')]),
  order('sem', '012', 'confirmed', 5, 'Wulan', '0812 555 0160', 'counter', '14.30', [L(2103), L(2049)]),
]
ORDERS.find((o) => o.no === '012' && o.outlet === 'gmp').paid = true
const COMING = [['Farah', '0812 555 0111', 'online', [L(2101, 2)]], ['Hendra', '0857 555 0133', 'counter', [L(2002, 1, 'Hot'), L(2053)]], ['Kezia', '0819 555 0177', 'online', [L(2013), L(2052)]]]
let coming = 0
const mine = () => ORDERS.filter((o) => o.outlet === S.outlet)
const fresh = () => mine().filter((o) => o.st === 'received').length

// ---- members ----
const MEMBERS = {
  'EE-7K2M-Q4RD': { n: 'Nadia', tel: '0812 555 0123', stamps: 7, pts: 42, life: 412, exp: '14 poin kedaluwarsa 30 Januari', h: [['18 Des', 'Struk GMP-88120', '+8 poin, +1 stamp'], ['14 Des', 'Tukar Matcha Latte', '−44 poin']] },
  'EE-3H9P-X2LC': { n: 'Bimo', tel: '0821 555 0129', stamps: 11, pts: 118, life: 836, exp: '20 poin kedaluwarsa 12 Februari', h: [['26 Des', 'Struk GMP-88431', '+14 poin, +3 stamp']] },
}
// a redemption code carries one member and one item, and works once
const CODES = { nadia: { m: 'EE-7K2M-Q4RD', id: 2003 }, bimo: { m: 'EE-3H9P-X2LC', id: 2018 } }
const USED = new Set(['GMP-88120', 'GMP-88431'])
const TIERS = [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]]
const CUP_W = [50, 68, 58, 50, 54, 48, 50, 54, 62, 44]

// ---- catalogue: price, stock and ingredient cost are kept per outlet ----
const COST = { 2001: 4200, 2002: 5400, 2048: 9600, 2003: 10800, 2006: 11400, 2017: 13200, 2011: 13800, 2018: 18000 }
const SHOP = Object.fromEntries(OUTLETS.map((o) => [o.id, new Map(PRODUCTS.map((p) => [p.id, { price: p.p, cost: COST[p.id] || 0, on: !(o.id === 'gmp' && [2019, 2053].includes(p.id)) }]))]))
const ptsOf = (c) => (c ? Math.max(1, Math.round(c / DIVISOR)) : 0)

// ---- settings ----
const RULES = [['earn', '1 poin untuk setiap', 10000, 'Rupiah'], ['welcome', 'Poin selamat datang', 50, 'poin'], ['bday', 'Poin ulang tahun', 50, 'poin, sekali setahun'], ['exp', 'Poin kedaluwarsa setelah', 6, 'bulan'], ['goal', 'Stamp untuk satu minuman gratis', 10, 'stamp'], ['max', 'Stamp paling banyak per struk', 10, 'stamp'], ['fee', 'Biaya layanan per pesanan', 0, 'Rupiah']]
const HOURS = OUTLETS.map((o) => [o.id, '08:00', '22:00', 15, 20])
const TEAM = [
  { n: 'Rani', e: 'rani@example.com', role: 'admin', out: [], on: true }, { n: 'Dimas', e: 'dimas@example.com', role: 'staff', out: ['gmp'], on: true },
  { n: 'Ayu', e: 'ayu@example.com', role: 'staff', out: ['tri'], on: true }, { n: 'Rizky', e: 'rizky@example.com', role: 'staff', out: ['sem', 'moi'], on: true }, { n: 'Tasya', e: 'tasya@example.com', role: 'staff', out: ['tng'], on: false },
]

// ---- sample sales, 1 November to today ----
const WEIGHT = { gmp: 1, tri: 0.82, sem: 0.7, moi: 0.64, feb: 0.52, tng: 0.45 }
const SALES = []
{
  let r = 7
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  for (let d = new Date('2026-11-01T00:00'); ; d.setDate(d.getDate() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (k > TODAY) break
    for (const o of OUTLETS) {
      const promo = k >= '2026-12-23', n = Math.round(44 * WEIGHT[o.id] * ([0, 6].includes(d.getDay()) ? 1.28 : 1) * (0.88 + rnd() * 0.26) * (promo ? 1.3 : 1) * (k === TODAY ? 0.5 : 1))
      SALES.push({ k, o: o.id, n, x: Math.round(n * 0.035 + rnd() * 0.6), rev: n * Math.round((promo ? 69 : 78) + rnd() * 8) * 1000, promo })
    }
  }
}
const SHARE = [[2006, 0.14], [2017, 0.11], [2003, 0.1], [2018, 0.085], [2101, 0.07], [2103, 0.062], [2055, 0.055], [2056, 0.05]]

const outletPick = (all) => `<select id="outlet" aria-label="Outlet">${all ? `<option value="">Semua outlet</option>` : ''}${OUTLETS.map((o) => `<option value="${o.id}" ${(all ? S.rout : S.outlet) === o.id ? 'selected' : ''}>${o.n}</option>`).join('')}</select>`
const head = (t, right = '', p = '') => `<div class="hd"><h1>${t}</h1>${right}${p ? `<p>${p}</p>` : ''}</div>`
const pic = (p) => p.src || (p.i ? 'img/' + p.i : '')
const thumb = (p) => (pic(p) ? `<img class="th" src="${pic(p)}" alt="" loading="lazy">` : '<span class="th" aria-hidden="true">Foto</span>')
const tabs = (a, names, on) => `<div class="tabs">${names.map((t, i) => `<button data-a="${a}" data-v="${i}" aria-pressed="${on === i}">${t}</button>`).join('')}</div>`
const items = (o) => o.lines.map((l) => `${l.q} ${esc(P.get(l.id).n)}`).join(', ')
const ago = (o) => { const m = NOW - o.at; return m < 1 ? 'baru saja' : `${m} menit lalu` }

function card(o) {
  const i = FLOW.indexOf(o.st), due = o.st === 'ready' && !o.paid
  return `<article class="card ${o.fresh ? 'new' : ''}"><header><b class="no">${o.no}</b><span class="sm mut">${ago(o)}</span></header>
    <p style="margin-top:8px"><b style="font-weight:600">${esc(o.name)}</b> <span class="mut sm">${o.tel}</span><br>Ambil ${o.pick || 'secepatnya'}</p>
    <ul>${o.lines.map((l) => `<li><b>${l.q}</b><span>${esc(P.get(l.id).n)}${l.o ? `<small>${l.o}</small>` : ''}${l.free ? `<small>Gratis, ditukar ${l.free} poin</small>` : ''}</span></li>`).join('')}</ul>
    ${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
    <div class="pay"><span class="tag ${o.paid ? 'ok' : 'due'}">${o.paid ? 'Lunas' : 'Bayar di kasir'}</span><b style="font-weight:600">${rp(o.total)}</b>${o.off ? `<span class="sm mut">${esc(o.off.n)}, hemat ${rp(o.off.amt)}</span>` : ''}</div>
    <button class="btn" data-a="next" data-v="${o.id}">${due ? 'Sudah diambil dan lunas' : NEXT[o.st]}</button><button class="tx" data-a="cancel" data-v="${o.id}">${i ? 'Batalkan' : 'Tolak'}</button></article>`
}

const owed = (o) => o.st === 'cancelled' && o.paid
const badge = (o) => FLOW.includes(o.st) ? `<span class="tag">${COLS[o.st]}</span>` : `<span class="tag ${o.st === 'completed' ? 'ok' : owed(o) ? 'bad' : ''}">${{ completed: 'Selesai', cancelled: owed(o) ? 'Perlu refund' : 'Dibatalkan', refunded: 'Sudah refund' }[o.st]}</span>`

// staff may only switch availability in their own outlet: no prices, no other item details
const soldOut = () => live().filter((p) => !SHOP[S.outlet].get(p.id).on)
const stockRow = (p) => { const on = SHOP[S.outlet].get(p.id).on, n = esc(p.n); return `<div class="srow ${on ? '' : 'off'}" id="s${p.id}">${thumb(p)}<span>${n}${on ? '' : '<br><span class="tag">Habis</span>'}</span><button class="sw" role="switch" aria-checked="${on}" aria-label="${n} tersedia" data-a="staffstock" data-v="${p.id}"></button></div>` }
function stockList() {
  const q = $('#sq').value.trim().toLowerCase(), l = S.stock.filter((id) => P.get(id).n.toLowerCase().includes(q))
  $('#slist').innerHTML = l.map((id) => stockRow(P.get(id))).join('') || '<p class="none">Tidak ada item dengan nama itu.</p>'
}

const V = {
  // management: every outlet in one list, and the only place where refunds are recorded
  'semua-pesanan': () => {
    const all = ORDERS.filter((o) => !S.rout || o.outlet === S.rout), pick = [() => true, (o) => FLOW.includes(o.st), (o) => o.st === 'completed', owed][S.mtab]
    const l = all.filter(pick).sort((a, b) => b.at - a.at), due = all.filter(owed).length
    return head('Pesanan', tabs('mtab', ['Semua', 'Berjalan', 'Selesai', `Perlu refund${due ? ` (${due})` : ''}`], S.mtab) + outletPick(1), 'Pesanan hari ini dari semua outlet. Staf outlet yang memprosesnya; refund dicatat di sini.')
      + `<div class="scroll"><table><thead><tr><th>No.</th><th>Outlet</th><th class="hide">Jam</th><th>Pelanggan</th><th class="hide">Isi</th><th class="num hide">Total</th><th class="hide">Bayar</th><th>Status</th><th></th></tr></thead><tbody>${l.map((o) => `<tr><td><b style="font-weight:600">${o.no}</b></td><td style="white-space:nowrap">${O(o.outlet).n.replace('E+E ', '')}</td><td class="hide">${hm(o.at)}</td><td>${esc(o.name)}</td><td class="hide">${items(o)}</td><td class="num hide">${rp(o.total)}</td><td class="hide">${o.paid ? 'Lunas' : 'Belum'}</td><td>${badge(o)}</td><td class="num">${o.paid && (o.st === 'completed' || owed(o)) ? `<button class="tx" data-a="refund" data-v="${o.id}">Refund</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="9" class="mut">Tidak ada pesanan di sini.</td></tr>'}</tbody></table></div>`
  },

  pesanan: () => {
    const done = mine().filter((o) => !FLOW.includes(o.st))
    const out = soldOut()
    return head('Pesanan', '<button class="btn ln" data-a="habis">Tandai habis</button>' + tabs('otab', ['Berjalan', 'Riwayat'], S.otab), out.length ? `Sedang habis: ${out.length > 4 ? `${out.length} item` : out.map((p) => esc(p.n)).join(', ')}` : '') + (S.otab
      ? `<div class="scroll"><table><thead><tr><th>No.</th><th class="hide">Jam</th><th>Pelanggan</th><th class="hide">Isi</th><th class="num">Total</th><th>Status</th></tr></thead><tbody>${done.map((o) => `<tr><td><b style="font-weight:600">${o.no}</b></td><td class="hide">${hm(o.at)}</td><td>${esc(o.name)}</td><td class="hide">${items(o)}</td><td class="num">${rp(o.total)}</td><td>${badge(o)}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Belum ada pesanan selesai hari ini.</td></tr>'}</tbody></table></div>`
      : `<div class="board">${FLOW.map((k) => { const l = mine().filter((o) => o.st === k).sort((a, b) => a.at - b.at); return `<section class="col"><h2>${COLS[k]}<span>${l.length}</span></h2>${l.map(card).join('') || '<p class="none">Kosong</p>'}</section>` }).join('')}</div>`)
  },

  stamp: () => {
    const m = MEMBERS[S.member]
    return head('Meja stamp', '', 'Untuk pembelian di kasir: tambah stamp dan poin dari struk, atau tukar hadiah member.') + `<div class="desk"><div>
      <form class="pan fm" data-f="find"><label>Kode member<input id="code" value="${S.member || ''}" placeholder="EE-XXXX-XXXX" autocomplete="off" autocapitalize="characters"></label><button class="btn">Cari member</button><button class="btn ln" type="button" data-a="scan">Pindai kode QR</button><p class="err" id="ferr" role="alert"></p>
      <p class="hint">Contoh kode:<br>${Object.entries(MEMBERS).map(([c, x]) => `<button class="tx" type="button" data-a="member" data-v="${c}">${c}</button> ${x.n}`).join('<br>')}</p></form></div>
      ${m ? `<section><div class="mem"><div><h2 style="font-size:22px">${m.n}</h2><span class="mut">${TIERS.findLast((t) => m.life >= t[1])[0]}, ${m.tel}</span></div><div><span class="mut sm">Stamp</span><b class="no">${m.stamps} / 10</b></div><div><span class="mut sm">Poin</span><b class="no">${m.pts}</b></div><span class="mut sm">${m.exp}</span></div>
        <div class="cups" role="img" aria-label="${Math.min(10, m.stamps)} dari 10 stamp">${CUP_W.map((w, i) => `<img src="img/cup${i}${i < m.stamps ? '-on' : ''}.png" alt="" style="--w:${w}">`).join('')}</div>
        <form class="pan fm" data-f="receipt"><h2>Tambah dari struk</h2><div class="two"><label>Nomor struk<input id="rno" placeholder="GMP-88502" autocomplete="off"></label><label>Jumlah bayar<input id="ramt" inputmode="numeric" placeholder="84.000" autocomplete="off"></label></div>
        <div><b style="font-weight:500">Jumlah minuman</b><div class="step"><button type="button" data-a="dr" data-v="-1" aria-label="Kurangi">−</button><output id="dr">${S.drinks}</output><button type="button" data-a="dr" data-v="1" aria-label="Tambah">+</button></div></div>
        <p class="prev" id="prev"></p><p class="err" id="rerr" role="alert"></p><button class="btn">Simpan struk</button></form>
        <div class="pair"><div class="pan"><h2>Tukar minuman gratis</h2><p class="mut" style="margin:4px 0 12px">${m.stamps >= 10 ? 'Stamp cukup. Sepuluh stamp dipakai, sisanya terbawa ke kartu berikutnya.' : `Kurang ${10 - m.stamps} stamp lagi.`}</p><button class="btn ln" data-a="freecup" ${m.stamps < 10 ? 'disabled' : ''}>Tukar 10 stamp</button></div>
        <div class="pan"><h2>Tukar poin</h2><p class="mut" style="margin:4px 0 12px">Member memilih item di HP-nya, lalu menunjukkan kode QR penukaran.</p><button class="btn ln" data-a="scan">Pindai kode tukar</button></div></div>
        <h2 style="margin:26px 0 4px">Riwayat</h2><table><tbody>${m.h.map(([d, t, c]) => `<tr><td class="mut">${d}</td><td>${esc(t)}</td><td class="num">${c}</td></tr>`).join('')}</tbody></table></section>`
      : '<section class="none"><p>Pindai QR di HP member atau ketik kodenya. Stamp, poin, dan riwayatnya muncul di sini.</p></section>'}</div>`
  },

  katalog: () => {
    const shop = SHOP[S.outlet], all = live().length, sold = live().filter((p) => !shop.get(p.id).on).length
    return head('Katalog', outletPick() + '<button class="btn" data-a="newitem">Tambah item</button>', `${all} item di menu, ${sold} habis. Harga dan stok diatur per outlet, dan langsung berlaku di aplikasi dan web.`)
      + `<div class="bar"><input id="q" type="search" placeholder="Cari nama" aria-label="Cari nama" value="${esc(S.q)}"><select id="cat" aria-label="Kategori"><option value="">Semua kategori</option>${CATS.map((c) => `<option ${S.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><select id="st" aria-label="Status">${[['', 'Semua status'], ['on', 'Tersedia'], ['off', 'Habis'], ['nophoto', 'Belum ada foto'], ['nocost', 'Biaya bahan kosong'], ['arch', 'Diarsipkan']].map(([v, t]) => `<option value="${v}" ${S.st === v ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="tx" data-a="cats">Kelola kategori</button><button class="tx" data-a="import">Impor menu</button></div><div id="rows">${rows()}</div>`
  },

  promo: () => head('Promo', '<button class="btn" data-a="newpromo">Buat promo</button>') + `<p class="rule"><b style="font-weight:600">Satu pesanan memakai satu promo.</b> Kalau pesanan cocok dengan beberapa promo, yang paling hemat dipilih otomatis.</p>
    ${PROMOS.map((p) => { const [t, c] = state(p); return `<article class="promo">${p.img ? `<img src="${p.img}" alt="">` : '<span class="ph">Belum ada banner</span>'}<div><h2>${esc(p.n)}</h2><p>${rule(p)}</p><dl><div><dt>Berlaku</dt><dd>${day(p.from)} sampai ${day(p.to, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div><div><dt>Outlet</dt><dd>${p.outlet ? O(p.outlet).n : 'Semua outlet'}</dd></div><div><dt>Banner tampil di</dt><dd>${[p.app && 'Aplikasi', p.web && 'Web'].filter(Boolean).join(' dan ') || 'Tidak ditampilkan'}</dd></div></dl></div>
      <div class="act"><span class="tag ${c}">${t}</span><button class="sw" role="switch" aria-checked="${p.on}" aria-label="Aktifkan ${esc(p.n)}" data-a="ptoggle" data-v="${p.id}"></button><button class="tx" data-a="editpromo" data-v="${p.id}">Ubah</button></div></article>` }).join('')}`,

  laporan: () => {
    const days = [...new Set(SALES.map((s) => s.k))].slice(S.range ? -S.range : 0), rowsIn = SALES.filter((s) => s.k >= days[0] && (!S.rout || s.o === S.rout))
    const rev = sum(rowsIn.map((s) => s.rev)), n = sum(rowsIn.map((s) => s.n)), x = sum(rowsIn.map((s) => s.x)), open = ORDERS.filter((o) => FLOW.includes(o.st) && (!S.rout || o.outlet === S.rout)).length
    const pr = rowsIn.filter((s) => s.promo), used = [[PROMOS[0].n, 0.61, 0.25], [PROMOS[1].n, 0.13, 0.36]].map(([t, a, b]) => { const c = Math.round(sum(pr.map((s) => s.n)) * a); return [t, c, Math.round((c * (sum(pr.map((s) => s.rev)) / (sum(pr.map((s) => s.n)) || 1)) * b) / 1000) * 1000] })
    const outs = OUTLETS.map((o) => [o.n, sum(rowsIn.filter((s) => s.o === o.id).map((s) => s.rev))]).sort((a, b) => b[1] - a[1])
    const prods = SHARE.map(([id, w]) => [esc(P.get(id).n), Math.round((rev * w) / P.get(id).p)]).sort((a, b) => b[1] - a[1]), tiers = [['Bronze', 1204], ['Silver', 386], ['Gold', 97], ['Platinum', 18]]
    return head('Laporan', tabs('range', ['7 hari', '30 hari', 'Semua'], [7, 30, 0].indexOf(S.range)) + outletPick(1), `Pesanan online yang selesai, ${day(days[0])} sampai ${day(days.at(-1))}. Hari ini baru sampai pukul ${hm(NOW)}. Semua angka contoh.`)
      + `<div class="kpi">${[['Penjualan', short(rev)], ['Pesanan selesai', n.toLocaleString('id-ID')], ['Rata-rata per pesanan', rp(rev / n)], ['Dibatalkan', ((x / (n + x)) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%'], ['Belum selesai', open]].map(([t, v]) => `<div><span>${t}</span><b>${v}</b></div>`).join('')}</div>
      <h2>Penjualan per hari</h2><div class="chart" id="chart"><svg role="img" aria-label="Penjualan per hari"></svg><div class="tip"></div></div>
      <details><summary>Lihat sebagai tabel</summary><table><thead><tr><th>Hari</th><th class="num">Pesanan</th><th class="num">Penjualan</th></tr></thead><tbody>${days.toReversed().map((k) => { const d = rowsIn.filter((s) => s.k === k); return `<tr><td>${day(k, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td class="num">${sum(d.map((s) => s.n))}</td><td class="num">${rp(sum(d.map((s) => s.rev)))}</td></tr>` }).join('')}</tbody></table></details>
      <div class="g2">${S.rout ? '' : `<section><h2>Penjualan per outlet</h2>${bars(outs, short)}</section>`}<section><h2>Paling banyak terjual</h2>${bars(prods, (v) => v.toLocaleString('id-ID') + ' item')}</section>
      <section><h2>Pemakaian promo</h2><table><thead><tr><th>Promo</th><th class="num">Pesanan</th><th class="num">Total potongan</th></tr></thead><tbody>${used.map(([t, c, a]) => `<tr><td>${t}</td><td class="num">${c.toLocaleString('id-ID')}</td><td class="num">${short(a)}</td></tr>`).join('')}</tbody></table></section>
      <section><h2>Member per tier</h2>${bars(tiers, (v) => v.toLocaleString('id-ID'))}<p class="mut" style="margin-top:10px">41% member memesan lebih dari sekali. Poin diberikan ${Math.round(rev / 10000).toLocaleString('id-ID')}, ditukar ${Math.round(rev / 10000 * 0.31).toLocaleString('id-ID')}.</p></section></div>`
  },

  pengaturan: () => head('Pengaturan') + tabs('set', ['Poin dan stamp', 'Jam buka', 'Akun'], S.set) + [
    () => `<form data-f="rules"><div class="set">${RULES.map(([k, t, v, u]) => `<label>${t}<input id="r-${k}" inputmode="numeric" value="${v.toLocaleString('id-ID')}"><small>${u}</small></label>`).join('')}<h2>Batas poin tiap tier</h2>${TIERS.map(([t, v], i) => `<label>${t}<input id="t-${i}" inputmode="numeric" value="${v.toLocaleString('id-ID')}" ${i ? '' : 'disabled'}></label>`).join('')}</div><p class="err" id="serr" role="alert"></p><button class="btn">Simpan aturan</button></form>`,
    () => `<p class="mut" style="margin:18px 0 8px">Pelanggan hanya bisa memilih jam ambil di dalam jam buka. Jam di bawah ini contoh.</p><form data-f="hours"><div class="scroll"><table><thead><tr><th>Outlet</th><th>Buka</th><th>Tutup</th><th>Jarak jam ambil</th><th>Waktu siap</th></tr></thead><tbody>${HOURS.map(([id, a, b, s, l]) => `<tr><td style="font-weight:500;white-space:nowrap">${O(id).n}</td><td><input id="h-${id}-a" type="time" value="${a}" aria-label="Buka ${O(id).n}"></td><td><input id="h-${id}-b" type="time" value="${b}" aria-label="Tutup ${O(id).n}"></td><td><select id="h-${id}-s" aria-label="Jarak jam ambil ${O(id).n}">${[10, 15, 30].map((x) => `<option ${x === s ? 'selected' : ''} value="${x}">${x} menit</option>`).join('')}</select></td><td><select id="h-${id}-l" aria-label="Waktu siap ${O(id).n}">${[10, 15, 20, 30].map((x) => `<option ${x === l ? 'selected' : ''} value="${x}">${x} menit</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div><p class="err" id="serr" role="alert"></p><button class="btn">Simpan jam buka</button></form>`,
    () => `<div class="hd" style="margin:20px 0 6px"><p style="margin:0;flex:1 1 300px">Akun hanya dibuat dari sini. Staf hanya membuka Pesanan dan Meja stamp di outletnya, dan bisa menandai item habis di sana. Manajemen membuka semua halaman di bagian ini.</p><button class="btn" data-a="newstaff">Tambah akun</button></div><div class="scroll"><table><thead><tr><th>Nama</th><th class="hide">Email</th><th>Peran</th><th>Outlet</th><th>Aktif</th></tr></thead><tbody>${TEAM.map((t, i) => `<tr class="${t.on ? '' : 'off'}"><td style="font-weight:500">${esc(t.n)}</td><td class="hide">${esc(t.e)}</td><td>${t.role === 'admin' ? 'Manajemen' : 'Staf'}</td><td>${t.role === 'admin' ? 'Semua' : t.out.map((o) => O(o).n.replace('E+E ', '')).join(', ')}</td><td><button class="sw" role="switch" aria-checked="${t.on}" aria-label="Akun ${esc(t.n)} aktif" data-a="tstaff" data-v="${i}" ${i ? '' : 'disabled'}></button></td></tr>`).join('')}</tbody></table></div>`,
  ][S.set](),
}
const short = (n) => (n >= 1e6 ? 'Rp\u00a0' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: n >= 1e8 ? 0 : 1 }) + '\u00a0jt' : rp(n))
const bars = (l, f) => { const m = Math.max(...l.map((x) => x[1])); return l.map(([t, v]) => `<div class="hb"><span>${t}</span><i style="width:${(v / m) * 100}%"></i><span>${f(v)}</span></div>`).join('') }

function rows() {
  const shop = SHOP[S.outlet], q = S.q.trim().toLowerCase(), arch = S.st === 'arch'
  const l = PRODUCTS.filter((p) => !!p.arch === arch && p.n.toLowerCase().includes(q) && (!S.cat || p.c === S.cat) && ({ on: shop.get(p.id).on, off: !shop.get(p.id).on, nophoto: !pic(p), nocost: !shop.get(p.id).cost }[S.st] ?? true))
  const sel = l.filter((p) => S.sel.has(p.id)); S.sel = new Set(sel.map((p) => p.id))
  return `${sel.length ? `<div class="bulk"><b style="font-weight:600">${sel.length} dipilih</b>${arch ? '<button class="tx" data-a="bulk" data-v="back">Kembalikan ke menu</button>' : `<button class="tx" data-a="bulk" data-v="on">Tandai tersedia</button><button class="tx" data-a="bulk" data-v="off">Tandai habis</button><button class="tx" data-a="bulk" data-v="arch">Arsipkan</button><select id="bcat" aria-label="Pindah kategori"><option value="">Pindah kategori</option>${CATS.map((c) => `<option>${esc(c)}</option>`).join('')}</select>`}<button class="tx" data-a="bulk" data-v="none">Batal pilih</button></div>` : ''}<table><thead><tr><th class="hide" style="width:36px"><input type="checkbox" id="all" aria-label="Pilih semua" ${l.length && sel.length === l.length ? 'checked' : ''}></th><th>Item</th><th class="hide">Kategori</th><th class="num">Harga</th><th class="num hide">Harga poin</th><th class="av">${arch ? '' : 'Tersedia'}</th><th></th></tr></thead><tbody>${l.map((p) => { const x = shop.get(p.id), n = esc(p.n); return `<tr class="${x.on && !arch ? '' : 'off'}"><td class="hide"><input type="checkbox" data-sel="${p.id}" aria-label="Pilih ${n}" ${S.sel.has(p.id) ? 'checked' : ''}></td><td><span class="pr">${thumb(p)}<span>${n}${x.on || arch ? '' : '<br><span class="tag">Habis</span>'}</span></span></td><td class="hide">${esc(p.c)}</td><td class="num">${rp(x.price)}</td><td class="num hide">${x.cost ? ptsOf(x.cost) : '<span class="mut">Belum diisi</span>'}</td><td class="av">${arch ? '' : `<button class="sw" role="switch" aria-checked="${x.on}" aria-label="${n} tersedia" data-a="stock" data-v="${p.id}"></button>`}</td><td class="num"><button class="tx" data-a="${arch ? 'restore' : 'edit'}" data-v="${p.id}">${arch ? 'Kembalikan' : 'Ubah'}</button></td></tr>` }).join('') || '<tr><td colspan="7" class="mut">Tidak ada item yang cocok.</td></tr>'}</tbody></table>`
}

// ---- daily sales: one series, so one colour and no legend ----
function chart() {
  const box = $('#chart'); if (!box) return
  const svg = $('svg', box), W = box.clientWidth, H = 240, l = 58, b = 26, t = 22
  const days = [...new Set(SALES.map((s) => s.k))].slice(S.range ? -S.range : 0)
  const d = days.map((k) => { const r = SALES.filter((s) => s.k === k && (!S.rout || s.o === S.rout)); return { k, rev: sum(r.map((s) => s.rev)), n: sum(r.map((s) => s.n)) } })
  const max = Math.max(...d.map((x) => x.rev)), step = [1e6, 2e6, 5e6, 1e7].find((s) => max / s <= 4.5) || 1e7, top = Math.ceil(max / step) * step
  const y = (v) => H - b - (v / top) * (H - b - t), bw = (W - l) / d.length, w = Math.min(24, Math.max(3, bw - 3)), every = Math.ceil(d.length / Math.max(3, Math.floor((W - l) / 74))), hi = d.findIndex((x) => x.rev === max)
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  svg.innerHTML = Array.from({ length: top / step + 1 }, (_, i) => `<line x1="${l}" x2="${W}" y1="${y(i * step)}" y2="${y(i * step)}" stroke="#dcdcd9"/><text x="${l - 10}" y="${y(i * step) + 4}" text-anchor="end">${i ? (i * step) / 1e6 + ' jt' : 0}</text>`).join('')
    + d.map((x, i) => { const cx = l + bw * (i + 0.5), yy = y(x.rev), h = H - b - yy; return `<g tabindex="0" data-i="${i}" aria-label="${day(x.k)}, ${rp(x.rev)}, ${x.n} pesanan"><rect x="${l + bw * i}" y="${t}" width="${bw}" height="${H - b - t}" fill="transparent"/><path class="b" fill="var(--ink)" d="M${cx - w / 2} ${H - b}v${-(h - Math.min(4, w / 2))}q0 ${-Math.min(4, w / 2)} ${Math.min(4, w / 2)} ${-Math.min(4, w / 2)}h${w - 2 * Math.min(4, w / 2)}q${Math.min(4, w / 2)} 0 ${Math.min(4, w / 2)} ${Math.min(4, w / 2)}V${H - b}z"/>${i === hi ? `<text class="hi" x="${Math.min(W - 34, Math.max(l + 34, cx))}" y="${yy - 7}" text-anchor="middle">${short(x.rev)}</text>` : ''}${i % every === 0 ? `<text x="${cx}" y="${H - 6}" text-anchor="middle">${day(x.k)}</text>` : ''}</g>` }).join('')
  const tip = $('.tip', box)
  const on = (e) => { const g = e.target.closest('g'); if (!g) { tip.style.opacity = 0; return } const x = d[g.dataset.i]; tip.innerHTML = `<b>${rp(x.rev)}</b>${day(x.k, { weekday: 'long', day: 'numeric', month: 'long' })}, ${x.n} pesanan${x.k === TODAY ? ' sampai sekarang' : ''}`; tip.style.left = Math.min(W - tip.offsetWidth / 2, Math.max(tip.offsetWidth / 2, l + bw * (+g.dataset.i + 0.5))) + 'px'; tip.style.top = y(x.rev) - 10 + 'px'; tip.style.opacity = 1 }
  svg.onpointermove = on; svg.onfocusin = on; svg.onpointerleave = svg.onfocusout = () => { tip.style.opacity = 0 }
}
const sizes = new ResizeObserver(chart)

// ---- render ----
const PARTS = {
  staff: { pages: [['pesanan', 'Pesanan', fresh, 'pesanan baru'], ['stamp', 'Meja stamp']], who: ['Dimas', 'E+E GMP'], mail: 'dimas@example.com', login: 'masuk-staf', title: 'Masuk staf', hint: 'Untuk kasir dan barista. Akun dibuat oleh manajemen.' },
  admin: { pages: [['laporan', 'Laporan'], ['semua-pesanan', 'Pesanan', () => ORDERS.filter(owed).length, 'perlu refund'], ['katalog', 'Katalog'], ['promo', 'Promo'], ['pengaturan', 'Pengaturan']], who: ['Rani', 'Manajemen, semua outlet'], mail: 'rani@example.com', login: 'masuk-manajemen', title: 'Masuk manajemen', hint: 'Untuk pemilik dan manajer. Akun staf dan akun member tidak bisa masuk di sini.' },
}
let page = 'pesanan'
function nav() {
  const part = PARTS[S.role]
  $('#nav').innerHTML = part.pages.map(([k, t, count, what]) => { const c = count?.(); return `<a href="#${k}" ${k === page ? 'aria-current="page"' : ''}>${t}${c ? `<em aria-label="${c} ${what}">${c}</em>` : ''}</a>` }).join('')
  $('#me').innerHTML = `<span><b style="font-weight:600">${part.who[0]}</b><br>${part.who[1]}</span><a href="#${part.login}">Keluar</a>`
  const n = $('#nav'), c = $('[aria-current]', n)
  if (c) n.scrollLeft = c.offsetLeft - n.offsetLeft - 60
}
function draw() {
  const part = PARTS[S.role], login = page === part.login
  $('#shell').className = 'shell ' + S.role + (login ? ' out' : '')
  for (const b of document.querySelectorAll('.mock [data-a=role]')) b.setAttribute('aria-pressed', b.dataset.v === S.role)
  sizes.disconnect()
  if (login) { $('#main').innerHTML = `<div class="login"><form data-f="login"><img class="logo" src="img/logo-black.png" alt="E+E Coffee Kitchen"><h1>${part.title}</h1><label>Email<input value="${part.mail}" readonly></label><label>Kata sandi<input type="password" value="contoh-saja" readonly autocomplete="off"></label><button class="btn">Masuk</button><p class="hint">${part.hint}</p></form></div>`; return }
  nav(); $('#main').innerHTML = V[page]()
  ORDERS.forEach((o) => { o.fresh = false })
  if (page === 'laporan') { chart(); sizes.observe($('#chart')) }
  if (page === 'stamp') preview()
}
function route() {
  const h = location.hash.slice(1), role = Object.keys(PARTS).find((k) => PARTS[k].login === h || PARTS[k].pages.some((p) => p[0] === h))
  page = role ? h : 'pesanan'; S.role = role || 'staff'; S.sel.clear()
  if (S.role === 'staff') S.outlet = 'gmp'
  if ($('#dlg').open) $('#dlg').close()
  draw(); scrollTo(0, 0)
}
const home = (role) => { location.hash = PARTS[role].pages[0][0] }
let tt
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = '' }, 2600) }
const keep = () => { const y = scrollY; draw(); scrollTo(0, y) }
const open = (html) => { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal() }
const ask = (t, p, yes, a, v, bad, extra = '') => open(`<div class="dg"><h2>${t}</h2><p>${p}</p>${extra}<div class="end"><button class="btn ln" data-a="close">Kembali</button><button class="btn ${bad ? 'bad' : ''}" data-a="${a}" data-v="${v}">${yes}</button></div></div>`)
const digits = (s) => +String(s).replace(/\D/g, '')
const find = (id) => ORDERS.find((o) => o.id === id)
function preview() { const a = digits($('#ramt')?.value || ''), e = $('#prev'); if (e) e.textContent = `Member mendapat ${Math.floor(a / 10000)} poin dan ${S.drinks} stamp` }

// ---- promo form ----
const clash = (f) => PROMOS.filter((p) => p.id !== f.id && p.on && p.from <= f.to && f.from <= p.to && (!p.outlet || !f.outlet || p.outlet === f.outlet) && (!p.ids.length || !f.ids.length || p.ids.some((i) => f.ids.includes(i))))
const ready = (f) => (!f.n.trim() ? 'Isi nama promo.' : f.type !== 'bxgy' && !(f.val > 0) ? 'Isi besar potongannya.' : f.type !== 'member' && f.type !== 'bxgy' && f.val > 100 ? 'Diskon paling besar 100%.' : f.type === 'bxgy' && !(f.buy > 0 && f.get > 0) ? 'Isi jumlah beli dan gratis.' : f.scope && !f.ids.length ? 'Pilih minimal satu item.' : !f.from || !f.to || f.from > f.to ? 'Tanggal selesai harus setelah tanggal mulai.' : '')
const sayPromo = (f) => { const c = f.from && f.to ? clash({ ...f, ids: f.scope ? f.ids : [] }) : []; return `<b style="font-weight:600">${rule({ ...f, ids: f.scope ? f.ids : [] })}</b>${c.length ? `<br>Waktunya bersamaan dengan ${new Intl.ListFormat('id').format(c.map((p) => esc(p.n)))}. Pelanggan mendapat yang paling hemat, tidak keduanya.` : ''}` }
function promoForm() {
  const f = S.form
  open(`<form data-f="promo"><h2>${f.id ? 'Ubah promo' : 'Buat promo'}</h2><label>Nama promo<input id="p-n" value="${esc(f.n)}" placeholder="Misalnya: Diskon Imlek 15%"></label>
    <label>Jenis<select id="p-type" style="width:100%">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === f.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${f.type === 'bxgy' ? `<div class="two"><label>Beli<input id="p-buy" inputmode="numeric" value="${f.buy || ''}"></label><label>Gratis<input id="p-get" inputmode="numeric" value="${f.get || ''}"></label></div>` : `<label>${f.type === 'member' ? 'Potongan per item (Rupiah)' : 'Diskon (%)'}<input id="p-val" inputmode="numeric" value="${f.val || ''}"></label>`}
    <fieldset><legend>Berlaku untuk</legend><div class="two"><label class="ck"><input type="radio" name="scope" id="p-all" ${f.scope ? '' : 'checked'}>Semua menu</label><label class="ck"><input type="radio" name="scope" id="p-some" ${f.scope ? 'checked' : ''}>Item tertentu</label></div>
    ${f.scope ? `<div class="pick">${live().map((p) => `<label class="ck"><input type="checkbox" data-pid="${p.id}" ${f.ids.includes(p.id) ? 'checked' : ''}>${esc(p.n)}</label>`).join('')}</div>` : ''}</fieldset>
    <div class="two"><label>Mulai<input id="p-from" type="date" value="${f.from}"></label><label>Selesai<input id="p-to" type="date" value="${f.to}"></label></div>
    <label>Outlet<select id="p-outlet" style="width:100%"><option value="">Semua outlet</option>${OUTLETS.map((o) => `<option value="${o.id}" ${f.outlet === o.id ? 'selected' : ''}>${o.n}</option>`).join('')}</select></label>
    <label>Gambar banner (16:9)<br><input id="p-img" type="file" accept="image/png,image/jpeg,image/webp" style="margin-top:8px;max-width:100%"></label>${f.img ? `<img src="${f.img}" alt="Banner saat ini" style="width:200px;aspect-ratio:16/9;object-fit:cover;border-radius:6px">` : ''}
    <fieldset><legend>Tampilkan banner di</legend><div class="two"><label class="ck"><input type="checkbox" id="p-app" ${f.app ? 'checked' : ''}>Aplikasi</label><label class="ck"><input type="checkbox" id="p-web" ${f.web ? 'checked' : ''}>Web</label></div></fieldset>
    <p class="rule" id="p-say" style="margin:0">${sayPromo(f)}</p><p class="err" id="p-err" role="alert"></p>
    <div class="end"><button class="btn ln" type="button" data-a="close">Batal</button><button class="btn">Simpan promo</button></div></form>`)
}

const A = {
  role: (v) => home(v),
  incoming: () => {
    const [n, t, p, l] = COMING[coming++ % COMING.length], no = String(Math.max(...mine().map((o) => +o.no), 0) + 1).padStart(3, '0'), o = order(S.outlet, no, 'received', 0, n, t, p, '', l)
    o.fresh = true; ORDERS.push(o); if (page === 'pesanan') { S.otab = 0; draw() } else if (page === 'semua-pesanan') draw(); else if (page !== PARTS[S.role].login) nav(); toast(`Pesanan baru ${no} dari ${n} di ${O(o.outlet).n}`)
  },
  otab: (v) => { S.otab = +v; draw() }, mtab: (v) => { S.mtab = +v; draw() },
  next: (v) => {
    const o = find(v)
    if (o.st === 'ready' && !o.paid) return ask(`Terima ${rp(o.total)}?`, `Pesanan ${o.no} atas nama ${esc(o.name)} dibayar di kasir. Setelah ini pesanan selesai dan poinnya masuk.`, 'Sudah dibayar', 'finish', v, 0, '<label>Nomor struk kasir <small>(boleh dikosongkan)</small><input id="orno" autocomplete="off"></label>')
    if (o.st === 'ready') return A.finish(v)
    o.st = FLOW[FLOW.indexOf(o.st) + 1]; draw(); toast(`Pesanan ${o.no}: ${COLS[o.st].toLowerCase()}`)
  },
  finish: (v) => { const o = find(v); o.st = 'completed'; o.paid = true; $('#dlg').close(); draw(); toast(`Pesanan ${o.no} selesai. ${o.name} mendapat ${Math.floor(o.total / 10000)} poin`) },
  cancel: (v) => { const o = find(v); ask(`${o.st === 'received' ? 'Tolak' : 'Batalkan'} pesanan ${o.no}?`, o.paid ? `${esc(o.name)} sudah membayar ${rp(o.total)}. Pesanan ini diteruskan ke manajemen untuk refund.` : `${esc(o.name)} belum membayar, jadi tidak perlu refund.`, o.st === 'received' ? 'Tolak pesanan' : 'Batalkan pesanan', 'docancel', v, 1) },
  docancel: (v) => { const o = find(v); o.st = 'cancelled'; $('#dlg').close(); draw(); toast(`Pesanan ${o.no} dibatalkan`) },
  refund: (v) => { const o = find(v); ask(`Tandai ${o.no} sudah refund?`, `Kembalikan ${rp(o.total)} lewat dashboard Midtrans dulu. Setelah ditandai, poin dari pesanan ini ditarik.`, 'Sudah refund', 'dorefund', v) },
  dorefund: (v) => { find(v).st = 'refunded'; $('#dlg').close(); draw(); toast('Ditandai sudah refund') },
  close: () => $('#dlg').close(),

  member: (v) => { S.member = v; S.drinks = 1; draw() },
  scan: () => open(`<div class="dg"><h2>Pindai kode QR</h2><div class="cam"><i></i><span>Arahkan kamera ke QR di HP member</span></div>
    <label>Atau unggah foto QR<br><input id="q-img" type="file" accept="image/*" style="margin-top:8px;max-width:100%"></label>
    <div class="rule" style="margin:0"><b style="font-weight:600">Contoh hasil pindai</b> <span class="mut sm">(kamera tidak dipakai di mockup)</span><br><button class="tx" data-a="scanned" data-v="EE-7K2M-Q4RD">Kartu member Nadia</button><br><button class="tx" data-a="code" data-v="nadia">Nadia menukar ${esc(P.get(2003).n)}</button><br><button class="tx" data-a="code" data-v="bimo">Bimo menukar ${esc(P.get(2018).n)}</button></div>
    <div class="end"><button class="btn ln" data-a="close">Tutup</button></div></div>`),
  scanned: (v) => { $('#dlg').close(); A.member(v); toast(`Kartu ${MEMBERS[v].n} terbaca`) },
  code: (v) => {
    const c = CODES[v], m = MEMBERS[c.m], p = P.get(c.id), x = SHOP[S.outlet].get(c.id), need = ptsOf(x.cost)
    A.member(c.m)
    const no = c.used ? 'Kode ini sudah dipakai. Minta member membuat kode baru di HP-nya.' : p.arch || !x.on ? `${esc(p.n)} sedang habis di ${O(S.outlet).n}.` : !need ? `${esc(p.n)} tidak bisa ditukar dengan poin.` : m.pts < need ? `Butuh ${need} poin, sedangkan ${m.n} punya ${m.pts}.` : ''
    if (no) return open(`<div class="dg"><h2>Tidak bisa ditukar</h2><p>${no}</p><div class="end"><button class="btn" data-a="close">Tutup</button></div></div>`)
    ask(`Berikan ${esc(p.n)} ke ${m.n}?`, `${need} poin dipakai. Saldo ${m.n} menjadi ${m.pts - need} poin.`, 'Berikan item', 'docode', v, 0, `<div class="pr">${thumb(p)}<span>${esc(p.n)}<br><span class="mut sm">Biasanya ${rp(x.price)}</span></span></div>`)
  },
  docode: (v) => { const c = CODES[v], m = MEMBERS[c.m], need = ptsOf(SHOP[S.outlet].get(c.id).cost); c.used = true; m.pts -= need; m.h.unshift(['Hari ini', 'Tukar ' + P.get(c.id).n, `−${need} poin`]); $('#dlg').close(); draw(); toast(`${P.get(c.id).n} ditukar`) },
  dr: (v) => { S.drinks = Math.min(10, Math.max(0, S.drinks + +v)); $('#dr').textContent = S.drinks; preview() },
  freecup: () => ask('Tukar 10 stamp?', `${MEMBERS[S.member].n} mendapat satu minuman gratis di ${O(S.outlet).n}.`, 'Tukar sekarang', 'dofree', ''),
  dofree: () => { const m = MEMBERS[S.member]; m.stamps -= 10; m.h.unshift(['Hari ini', 'Minuman gratis', '−10 stamp']); $('#dlg').close(); draw(); toast('Minuman gratis ditukar') },

  habis: () => {
    S.stock = [...soldOut(), ...live().filter((p) => SHOP[S.outlet].get(p.id).on)].map((p) => p.id) // sold-out items first; the order stays put while switching
    open(`<div class="dg"><h2>Tandai habis</h2><p class="mut">Matikan item yang habis di ${O(S.outlet).n}. Pelanggan tidak bisa memesannya sampai dinyalakan lagi.</p><input id="sq" type="search" placeholder="Cari nama item" aria-label="Cari nama item" autocomplete="off"><div class="slist" id="slist"></div><div class="end"><button class="btn" data-a="close">Selesai</button></div></div>`); stockList()
  },
  staffstock: (v) => {
    const p = P.get(+v), x = SHOP[S.outlet].get(p.id); x.on = !x.on
    $('#s' + p.id).outerHTML = stockRow(p); $(`#s${p.id} .sw`).focus({ preventScroll: true }); keep()
  },
  stock: (v) => { const x = SHOP[S.outlet].get(+v); x.on = !x.on; keep(); toast(`${P.get(+v).n} ${x.on ? 'tersedia lagi' : 'ditandai habis'} di ${O(S.outlet).n}`) },
  edit: (v) => itemForm(P.get(+v)),
  newitem: () => itemForm({ id: 0, n: '', c: S.cat || CATS[0], d: '', i: null, k: null }),
  archive: (v) => { P.get(+v).arch = true; $('#dlg').close(); keep(); toast(`${P.get(+v).n} diarsipkan. Item ini hilang dari aplikasi dan web`) },
  restore: (v) => { P.get(+v).arch = false; keep(); toast(`${P.get(+v).n} kembali ke menu`) },
  bulk: (v) => {
    const n = S.sel.size
    for (const id of S.sel) { if (v === 'on' || v === 'off') SHOP[S.outlet].get(id).on = v === 'on'; if (v === 'arch' || v === 'back') P.get(id).arch = v === 'arch' }
    S.sel.clear(); keep(); if (v !== 'none') toast(`${n} item ${{ on: 'tersedia', off: 'ditandai habis', arch: 'diarsipkan', back: 'kembali ke menu' }[v]}`)
  },
  cats: () => { S.cats = CATS.map((c) => ({ old: c, n: c })); catForm() },
  catup: (v) => { readCats(); const i = +v; [S.cats[i - 1], S.cats[i]] = [S.cats[i], S.cats[i - 1]]; catForm() },
  catdel: (v) => { readCats(); S.cats.splice(+v, 1); catForm() },
  catadd: () => { readCats(); S.cats.push({ old: '', n: '' }); catForm(); $('#c-' + (S.cats.length - 1)).focus() },
  import: () => open(`<form data-f="import"><h2>Impor menu</h2><p class="mut">Satu item per baris: kategori, nama, harga. Pisahkan dengan titik koma, atau tempel langsung dari Excel.</p><label>Daftar item<textarea id="imp" rows="6" placeholder="Coffee; Flat White; 42" spellcheck="false"></textarea></label><button class="tx" type="button" data-a="sample" style="justify-self:start;padding:0">Isi dengan contoh</button><div id="imp-say"></div><div class="end"><button class="btn ln" type="button" data-a="close">Batal</button><button class="btn" id="imp-go" disabled>Impor</button></div></form>`),
  sample: () => { $('#imp').value = 'Coffee; Flat White; 42\nCoffee; Latte; 44.000\nTea; Earl Grey; 35\nSeasonal; Pumpkin Latte; 52\nTea; Lemon Tea; gratis'; sayImport() },

  newpromo: () => { S.form = { id: 0, n: '', type: 'pct', val: 10, buy: 2, get: 1, ids: [], scope: false, from: TODAY, to: '2027-01-31', outlet: '', img: '', on: true, app: true, web: true }; promoForm() },
  editpromo: (v) => { const p = PROMOS.find((x) => x.id === +v); S.form = { ...p, ids: [...p.ids], scope: p.ids.length > 0 }; promoForm() },
  ptoggle: (v) => { const p = PROMOS.find((x) => x.id === +v); p.on = !p.on; draw(); toast(p.on ? 'Promo aktif' : 'Promo dijeda, bannernya hilang dari aplikasi dan web') },

  range: (v) => { S.range = [7, 30, 0][v]; draw() }, set: (v) => { S.set = +v; draw() },
  tstaff: (v) => { const t = TEAM[v]; t.on = !t.on; draw(); toast(t.on ? `Akun ${t.n} aktif` : `${t.n} tidak bisa masuk lagi`) },
  newstaff: () => open(`<form data-f="staff"><h2>Tambah akun</h2><label>Nama<input id="s-n" autocomplete="off"></label><label>Email<input id="s-e" type="email" autocomplete="off"></label><label>Peran<select id="s-r" style="width:100%"><option value="staff">Staf outlet</option><option value="admin">Manajemen</option></select></label><fieldset id="s-out"><legend>Outlet</legend><div class="two">${OUTLETS.map((o) => `<label class="ck"><input type="checkbox" data-out="${o.id}">${o.n}</label>`).join('')}</div></fieldset><p class="err" id="s-err" role="alert"></p><div class="end"><button class="btn ln" type="button" data-a="close">Batal</button><button class="btn">Tambah akun</button></div></form>`),
}
function itemForm(p) {
  const x = SHOP[S.outlet].get(p.id) || { price: 0, cost: 0 }, k = p.k || {}; S.item = { ...p }
  open(`<form data-f="item"><h2>${p.id ? 'Ubah item' : 'Tambah item'}</h2><div class="ph2"><span id="i-pic">${thumb(p)}</span><label>${pic(p) ? 'Ganti foto' : 'Foto'}<br><input id="i-img" type="file" accept="image/png,image/jpeg,image/webp" style="margin-top:6px;max-width:100%"></label></div>
    <div class="two"><label>Nama<input id="i-n" value="${esc(p.n)}" autocomplete="off"></label><label>Kategori<select id="i-c" style="width:100%">${CATS.map((c) => `<option ${c === p.c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
    <div class="two"><label>Harga jual<input id="i-price" inputmode="numeric" value="${x.price ? x.price.toLocaleString('id-ID') : ''}"></label><label>Biaya bahan<input id="i-cost" inputmode="numeric" value="${x.cost ? x.cost.toLocaleString('id-ID') : ''}"></label></div><p class="rule" id="i-say" style="margin:0"></p>
    ${p.id ? `<label class="ck"><input type="checkbox" id="i-all">Terapkan harga ini ke semua outlet, bukan hanya ${O(S.outlet).n}</label>` : `<p class="hint">Item baru langsung ada di semua outlet dengan harga ini.</p>`}
    <label>Deskripsi di aplikasi<textarea id="i-d" rows="3">${esc(p.d || '')}</textarea></label>
    <fieldset><legend>Pilihan untuk pelanggan</legend><div class="two">${[['temps', 'Panas atau dingin', k.temps === 'both'], ['sugar', 'Kadar gula', k.sugar], ['ice', 'Jumlah es', k.ice], ['milk', 'Susu oat', k.milk]].map(([a, t, on]) => `<label class="ck"><input type="checkbox" id="k-${a}" ${on ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>
    <p class="err" id="i-err" role="alert"></p><div class="end">${p.id ? `<button class="tx" type="button" data-a="archive" data-v="${p.id}" style="margin-right:auto">Arsipkan</button>` : ''}<button class="btn ln" type="button" data-a="close">Batal</button><button class="btn">${p.id ? 'Simpan' : 'Tambah item'}</button></div></form>`); sayItem()
}
const addItem = (p, price, cost) => { p.id = Math.max(...PRODUCTS.map((x) => x.id)) + 1; PRODUCTS.push(p); P.set(p.id, p); for (const o of OUTLETS) SHOP[o.id].set(p.id, { price, cost, on: true }) }
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

// ---- categories: edited as a draft, applied on save ----
const readCats = () => S.cats.forEach((c, i) => { c.n = $('#c-' + i).value })
function catForm(err = '') {
  open(`<form data-f="cats"><h2>Kelola kategori</h2><p class="mut">Urutan di sini sama dengan urutan di aplikasi. Kategori yang masih berisi tidak bisa dihapus.</p><div>${S.cats.map((c, i) => { const n = PRODUCTS.filter((p) => c.old && p.c === c.old).length; return `<div class="crow"><input id="c-${i}" value="${esc(c.n)}" aria-label="Nama kategori ${i + 1}" placeholder="Nama kategori"><span class="mut sm">${n} item</span><button class="tx" type="button" data-a="catup" data-v="${i}" ${i ? '' : 'disabled'} aria-label="Naikkan ${esc(c.n)}">Naik</button><button class="tx" type="button" data-a="catdel" data-v="${i}" ${n ? 'disabled' : ''} aria-label="Hapus ${esc(c.n)}">Hapus</button></div>` }).join('')}</div><button class="tx" type="button" data-a="catadd" style="justify-self:start;padding:0">Tambah kategori</button><p class="err" id="c-err" role="alert">${err}</p><div class="end"><button class="btn ln" type="button" data-a="close">Batal</button><button class="btn">Simpan kategori</button></div></form>`)
}

// ---- import: "Kategori; Nama; Harga" per line, prices under 1000 mean thousands ----
function parseImport() {
  const seen = []
  return $('#imp').value.split('\n').map((t) => t.trim()).filter(Boolean).map((t) => {
    const [c, n, h] = t.split(/[;\t|]/).map((x) => x.trim()), raw = digits(h || ''), price = raw < 1000 ? raw * 1000 : raw, old = n && PRODUCTS.find((p) => same(p.n, n))
    if (!c || !n || !price) return { t, bad: !c || !n ? 'kategori atau nama kosong' : 'harga tidak terbaca' }
    if (seen.some((x) => same(x, n))) return { t, bad: 'nama muncul dua kali' }
    seen.push(n)
    return { c: CATS.find((x) => same(x, c)) || c, n, price, old, now: old && SHOP[S.outlet].get(old.id).price }
  })
}
function sayImport() {
  const l = parseImport(), ok = l.filter((x) => !x.bad && x.now !== x.price)
  $('#imp-go').disabled = !ok.length; $('#imp-go').textContent = ok.length ? `Impor ${ok.length} item` : 'Impor'
  $('#imp-say').innerHTML = l.length ? `<table><tbody>${l.map((x) => `<tr><td>${esc(x.bad ? x.t : x.n)}${x.bad || x.old || CATS.includes(x.c) ? '' : `<br><span class="mut sm">Kategori baru: ${esc(x.c)}</span>`}</td><td>${x.bad ? `<span class="tag bad" style="white-space:normal">Dilewati: ${x.bad}</span>` : x.old ? (x.now === x.price ? '<span class="tag">Tidak berubah</span>' : '<span class="tag due">Harga berubah</span>') : '<span class="tag ok">Baru</span>'}</td><td class="num">${x.bad ? '' : x.old && x.now !== x.price ? `<s class="mut">${rp(x.now)}</s><br>${rp(x.price)}` : rp(x.price)}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:8px">Harga berlaku di semua outlet.</p>` : ''
}
function sayItem() { const c = digits($('#i-cost').value); $('#i-say').textContent = c ? `Bisa ditukar dengan ${ptsOf(c)} poin.` : 'Tanpa biaya bahan, item ini tidak bisa ditukar dengan poin.' }

const F = {
  login: () => home(S.role),
  find: () => { const c = $('#code').value.trim().toUpperCase(); if (MEMBERS[c]) A.member(c); else $('#ferr').textContent = 'Kode tidak ditemukan. Cek lagi atau pindai QR.' },
  receipt: () => {
    const no = $('#rno').value.toUpperCase().replace(/[^A-Z0-9-]/g, ''), a = digits($('#ramt').value), pts = Math.floor(a / 10000), m = MEMBERS[S.member], e = $('#rerr')
    if (!no) { e.textContent = 'Isi nomor struk.'; return } if (!a) { e.textContent = 'Isi jumlah bayar.'; return }
    if (USED.has(no)) { e.textContent = `Struk ${no} sudah pernah dipakai.`; return } if (!pts && !S.drinks) { e.textContent = 'Struk ini tidak menghasilkan poin atau stamp.'; return }
    USED.add(no); m.pts += pts; m.life += pts; m.stamps += S.drinks; m.h.unshift(['Hari ini', 'Struk ' + no, `+${pts} poin, +${S.drinks} stamp`]); S.drinks = 1; draw(); toast(`Tersimpan untuk ${m.n}`)
  },
  item: () => {
    const p = S.item, n = $('#i-n').value.trim(), price = digits($('#i-price').value), cost = digits($('#i-cost').value)
    const er = !n ? 'Isi nama item.' : PRODUCTS.some((x) => x.id !== p.id && same(x.n, n)) ? `Sudah ada item bernama ${n}.` : !price ? 'Isi harga jual.' : cost > price ? 'Biaya bahan lebih besar dari harga jual.' : ''
    if (er) { $('#i-err').textContent = er; return }
    const on = (a) => $('#k-' + a).checked, k = { temps: on('temps') ? 'both' : p.k?.temps === 'both' ? null : p.k?.temps ?? null, sugar: on('sugar'), ice: on('ice'), milk: on('milk') }
    const v = { n, c: $('#i-c').value, d: $('#i-d').value.trim(), src: p.src, k }
    if (p.id) { Object.assign(P.get(p.id), v); for (const o of $('#i-all').checked ? OUTLETS.map((x) => x.id) : [S.outlet]) Object.assign(SHOP[o].get(p.id), { price, cost }) } else addItem({ i: null, ...v }, price, cost)
    $('#dlg').close(); keep(); toast(p.id ? 'Tersimpan. Perubahan langsung tampil di aplikasi dan web' : `${n} masuk ke menu`)
  },
  cats: () => {
    readCats(); const n = S.cats.map((c) => c.n.trim())
    const er = n.some((x) => !x) ? 'Isi nama kategori.' : n.some((x, i) => n.findIndex((y) => same(x, y)) !== i) ? 'Ada dua kategori dengan nama yang sama.' : ''
    if (er) return catForm(er)
    const to = new Map(S.cats.filter((c) => c.old).map((c) => [c.old, c.n.trim()])); for (const p of PRODUCTS) p.c = to.get(p.c) ?? p.c
    S.cat = to.get(S.cat) ?? ''; CATS.splice(0, CATS.length, ...n); $('#dlg').close(); draw(); toast('Kategori tersimpan')
  },
  import: () => {
    const l = parseImport().filter((x) => !x.bad && x.now !== x.price)
    for (const x of l) { if (!x.old && !CATS.includes(x.c)) CATS.push(x.c); if (x.old) for (const o of OUTLETS) SHOP[o.id].get(x.old.id).price = x.price; else addItem({ n: x.n, c: x.c, d: '', i: null, k: null }, x.price, 0) }
    $('#dlg').close(); draw(); toast(`${l.length} item diimpor`)
  },
  promo: () => {
    const f = S.form, e = ready(f); if (e) { $('#p-err').textContent = e; return }
    const { scope, ...p } = f; if (!scope) p.ids = []
    if (p.id) Object.assign(PROMOS.find((x) => x.id === p.id), p); else PROMOS.push({ ...p, id: Math.max(...PROMOS.map((x) => x.id)) + 1 })
    $('#dlg').close(); draw(); toast('Promo tersimpan')
  },
  rules: () => { const t = TIERS.map((_, i) => digits($('#t-' + i).value)); if (t.some((x, i) => i && x <= t[i - 1])) { $('#serr').textContent = 'Batas tier harus naik dari Bronze ke Platinum.'; return } if (!digits($('#r-earn').value)) { $('#serr').textContent = 'Nilai untuk 1 poin tidak boleh nol.'; return } RULES.forEach((r) => { r[2] = digits($('#r-' + r[0]).value) }); t.forEach((x, i) => { TIERS[i][1] = x }); draw(); toast('Aturan tersimpan') },
  hours: () => { const bad = HOURS.find(([id]) => $(`#h-${id}-a`).value >= $(`#h-${id}-b`).value); if (bad) { $('#serr').textContent = `${O(bad[0]).n}: jam tutup harus setelah jam buka.`; return } HOURS.forEach((h) => { h[1] = $(`#h-${h[0]}-a`).value; h[2] = $(`#h-${h[0]}-b`).value; h[3] = +$(`#h-${h[0]}-s`).value; h[4] = +$(`#h-${h[0]}-l`).value }); draw(); toast('Jam buka tersimpan') },
  staff: () => {
    const n = $('#s-n').value.trim(), e = $('#s-e').value.trim(), role = $('#s-r').value, out = [...document.querySelectorAll('[data-out]:checked')].map((x) => x.dataset.out)
    const er = !n ? 'Isi nama.' : !/^\S+@\S+\.\S+$/.test(e) ? 'Isi email yang benar.' : role === 'staff' && !out.length ? 'Pilih minimal satu outlet.' : ''
    if (er) { $('#s-err').textContent = er; return } TEAM.push({ n, e, role, out, on: true }); $('#dlg').close(); draw(); toast(`Akun ${n} dibuat`)
  },
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v); else if (e.target === $('#dlg')) $('#dlg').close() })
document.addEventListener('submit', (e) => { e.preventDefault(); F[e.target.dataset.f]() })
document.addEventListener('input', (e) => {
  const t = e.target
  if (t.id === 'q') { S.q = t.value; $('#rows').innerHTML = rows() } else if (t.id === 'ramt') preview()
  else if (t.id === 'i-cost') sayItem()
  else if (t.id === 'imp') sayImport()
  else if (t.id === 'sq') stockList()
  else if (t.closest('[data-f=promo]')) {
    const f = S.form
    if (t.dataset.pid) f.ids = t.checked ? [...f.ids, +t.dataset.pid] : f.ids.filter((x) => x !== +t.dataset.pid)
    const k = t.id.slice(2); if (['n', 'from', 'to', 'outlet'].includes(k)) f[k] = t.value; if (['val', 'buy', 'get'].includes(k)) f[k] = digits(t.value); if (['app', 'web'].includes(k)) f[k] = t.checked
    if ($('#p-say')) $('#p-say').innerHTML = sayPromo(f)
  }
})
document.addEventListener('change', (e) => {
  const t = e.target
  if (t.id === 'outlet') { if (page === 'laporan' || page === 'semua-pesanan') S.rout = t.value; else S.outlet = t.value; draw() }
  else if (t.id === 'all' || t.dataset.sel) {
    for (const c of t.id === 'all' ? document.querySelectorAll('[data-sel]') : [t]) S.sel[t.checked ? 'add' : 'delete'](+c.dataset.sel)
    $('#rows').innerHTML = rows(); $(t.id === 'all' ? '#all' : `[data-sel="${t.dataset.sel}"]`).focus()
  } else if (t.id === 'bcat' && t.value) { const n = S.sel.size; for (const id of S.sel) P.get(id).c = t.value; S.sel.clear(); keep(); toast(`${n} item dipindah ke ${t.value}`) }
  else if (t.id === 'i-img' && t.files[0]) { S.item.src = URL.createObjectURL(t.files[0]); $('#i-pic').innerHTML = thumb(S.item) }
  else if (t.id === 'q-img' && t.files[0]) A.scanned('EE-7K2M-Q4RD')
  else if (t.id === 'cat' || t.id === 'st') { S[t.id] = t.value; $('#rows').innerHTML = rows() }
  else if (t.id === 's-r') $('#s-out').hidden = t.value === 'admin'
  else if (t.id === 'p-type') { S.form.type = t.value; S.form.val = { pct: 10, second: 50, member: 5000 }[t.value] || 0; promoForm(); $('#p-type').focus() }
  else if (t.id === 'p-all' || t.id === 'p-some') { S.form.scope = t.id === 'p-some'; promoForm(); $('#' + t.id).focus() }
  else if (t.id === 'p-img' && t.files[0]) { S.form.img = URL.createObjectURL(t.files[0]); promoForm() }
})
addEventListener('hashchange', route)
route()
}
