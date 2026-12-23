import { rp } from './money'
import type { DeskEntry } from './office-data'
import { drinkGroups, type Choice } from './options'
import type { Order, OrderStatus } from './orders'
import { normalizePhone } from './phone'
import type { PromoRow, PromoType } from './promos'
import { parseQr } from './qr'

// What the back office says, in Indonesian. No server code in here, so the client may use it too.

const errors: Record<string, string> = {
  bad_request: 'Ada isian yang belum benar. Periksa lagi.',
  forbidden: 'Akun ini tidak boleh melakukan itu.',
  not_found: 'Datanya tidak ditemukan. Mungkin sudah dihapus atau diubah.',
  receipt_used: 'Nomor struk ini sudah pernah dipakai.',
  invalid_receipt: 'Nomor struk hanya boleh berisi huruf, angka, dan tanda hubung.',
  invalid_amount: 'Jumlah bayarnya melebihi batas untuk satu struk. Periksa lagi.',
  invalid_drinks: 'Jumlah minumannya melebihi batas untuk satu struk.',
  nothing_to_save: 'Struk ini tidak menghasilkan poin atau stamp.',
  not_enough_stamps: 'Stamp member belum cukup.',
  insufficient_points: 'Poin member tidak cukup.',
  not_redeemable: 'Item ini tidak bisa ditukar dengan poin.',
  already_confirmed: 'Kode ini sudah dipakai. Minta member membuat kode baru di HP-nya.',
  request_expired: 'Kode ini sudah lebih dari satu hari. Minta member membuat kode baru di HP-nya.',
  invalid_transition: 'Pesanan ini sudah diubah dari perangkat lain. Daftarnya baru saja diperbarui.',
  not_paid: 'Pesanan ini belum dibayar.',
  name_taken: 'Nama itu sudah dipakai.',
  category_not_empty: 'Pindahkan dulu item yang ada di kategori ini.',
  bad_file: 'Pakai gambar WebP, PNG, atau JPEG, paling besar 2 MB.',
  email_taken: 'Email itu sudah punya akun.',
  own_account: 'Akun Anda sendiri tidak bisa dimatikan atau dijadikan staf.',
  bad_password: 'Kata sandi harus 12 sampai 72 karakter.',
  weak_password: 'Kata sandi ini terlalu mudah ditebak. Pakai yang lain.',
}
export const officeError = (code: string): string => (Object.hasOwn(errors, code) ? errors[code] : 'Ada gangguan. Coba lagi.')

/** What was typed as an amount: 84.000, Rp 84,000, 84000 and 84.000,00 are the same. Nothing typed is 0. */
export const digits = (s: string): number => Number(s.trim().replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''))
/** 84.000 */
export const grouped = (n: number): string => rp(n).slice(2)

/** +6281255500123 as people here write it: 0812 5550 0123. Foreign numbers stay as they are. */
export const phoneText = (p: string): string => (p.startsWith('+62') ? '0' + p.slice(3) : p).replace(/^(0\d{3})(\d{4})(\d+)$/, '$1 $2 $3')

export function agoText(at: string, now: string): string {
  const m = Math.floor((Date.parse(now) - Date.parse(at)) / 60_000)
  return m < 1 ? 'baru saja' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.floor(m / 60)} jam lalu` : `${Math.floor(m / 1440)} hari lalu`
}

// ---- orders ----

export type Tag = { text: string; tone: '' | 'ok' | 'due' | 'bad' }

/** The board: one column per status, with the button that moves an order on. */
export const COLUMNS = [
  { status: 'received', title: 'Baru', next: 'Terima', to: 'confirmed' },
  { status: 'confirmed', title: 'Diterima', next: 'Mulai siapkan', to: 'preparing' },
  { status: 'preparing', title: 'Disiapkan', next: 'Siap diambil', to: 'ready' },
  { status: 'ready', title: 'Siap diambil', next: 'Sudah diambil', to: 'completed' },
] as const satisfies { status: OrderStatus; title: string; next: string; to: OrderStatus }[]

export function orderTag(o: Pick<Order, 'status' | 'refundDue'>): Tag {
  switch (o.status) {
    case 'awaiting_payment': return { text: 'Menunggu bayar', tone: '' }
    case 'completed': return { text: 'Selesai', tone: 'ok' }
    case 'cancelled': return o.refundDue ? { text: 'Perlu refund', tone: 'bad' } : { text: 'Dibatalkan', tone: '' }
    case 'refunded': return { text: 'Sudah refund', tone: '' }
    default: return { text: COLUMNS.find((c) => c.status === o.status)!.title, tone: '' }
  }
}

export function paidTag(o: Pick<Order, 'payment' | 'paymentStatus'>): Tag {
  if (o.paymentStatus === 'paid') return { text: 'Lunas', tone: 'ok' }
  return o.payment === 'counter' && o.paymentStatus === 'pending' ? { text: 'Bayar di kasir', tone: 'due' } : { text: 'Pembayaran batal', tone: 'bad' }
}

export const serviceText = (o: Pick<Order, 'service'>): string => (o.service === 'dine_in' ? 'Makan di tempat' : 'Bawa pulang')

const usual = drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 0).filter((g) => g.name !== 'Temperature').map((g) => g.default)
/** What the bar has to do differently: "Iced, Less Sugar". Regular sugar, ice and milk go without saying. */
export const choiceText = (options: Choice[]): string => options.map((o) => o.choice).filter((c) => !usual.includes(c)).join(', ')

export function cancelText(o: Pick<Order, 'pickupName' | 'total' | 'pointsUsed' | 'paymentStatus'>): string {
  const back = o.pointsUsed ? `${o.pointsUsed} poin kembali ke ${o.pickupName}.` : ''
  if (!o.total) return `Pesanan ini dibayar dengan poin. ${back}`.trim()
  return `${o.pickupName} ${o.paymentStatus === 'paid' ? `sudah membayar ${rp(o.total)}. Pesanan ini diteruskan ke manajemen untuk refund.` : 'belum membayar, jadi tidak perlu refund.'} ${back}`.trim()
}

export function refundText(o: Pick<Order, 'pickupName' | 'total' | 'payment' | 'outlet' | 'pointsEarned' | 'pointsUsed' | 'status'>): string {
  const money = !o.total ? 'Pesanan ini dibayar dengan poin, jadi tidak ada uang yang dikembalikan.'
    : o.payment === 'gateway' ? `Kembalikan ${rp(o.total)} lewat dashboard Midtrans dulu.` : `Kembalikan ${rp(o.total)} ke ${o.pickupName} di kasir ${o.outlet.name} dulu.`
  const points = [o.pointsEarned > 0 && `${o.pointsEarned} poin dari pesanan ini ditarik`, o.pointsUsed > 0 && o.status !== 'cancelled' && `${o.pointsUsed} poin yang dipakai kembali ke ${o.pickupName}`].filter(Boolean).join(', dan ')
  return points ? `${money} Setelah ditandai, ${points}.` : money
}

// ---- stamp desk ----

const LEDGER: Record<string, string> = {
  welcome: 'Poin selamat datang', order_earn: 'Pesanan di aplikasi', redeem_hold: 'Ditukar di pesanan', redeem_release: 'Poin dari pesanan yang batal', redeem_counter: 'Ditukar di kasir',
  earn_reverse: 'Pesanan di-refund', birthday: 'Hadiah ulang tahun', adjust: 'Koreksi poin', redeem: 'Minuman gratis',
}
export function ledgerText(e: DeskEntry): { what: string; change: string } {
  const change = ([[e.points, 'poin'], [e.stamps, 'stamp']] as const).filter(([n]) => n).map(([n, unit]) => `${n < 0 ? '−' : '+'}${Math.abs(n)} ${unit}`)
  return { what: e.receiptNo ? `Struk ${e.receiptNo}` : LEDGER[e.kind] ?? e.kind, change: change.join(', ') }
}

/** Who is meant at the stamp desk: a scanned QR code, a member code in any spelling, or a phone number. */
export function memberKey(text: string): { code: string; requestId?: string } | { phone: string } {
  const qr = parseQr(text)
  if (qr) return qr
  const code = text.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^(?:EE)?(.{4})(.{4})$/)
  if (code) return { code: `EE-${code[1]}-${code[2]}` }
  const phone = normalizePhone(text)
  return phone ? { phone } : { code: text.trim().toUpperCase() }
}

// ---- catalogue and promos ----

export const categoryText = (c: { name: string; hidden: boolean }): string => (c.hidden ? `${c.name} (disembunyikan)` : c.name)

export const PROMO_NAMES: Record<PromoType, string> = { percent: 'Diskon persen', buy_x_get_y: 'Beli X gratis Y', second_cup: 'Cup kedua diskon', member_price: 'Harga khusus member' }
const listed = new Intl.ListFormat('id')
export const listText = (l: string[]): string => listed.format(l)

export function promoRule(p: Pick<PromoRow, 'type' | 'value' | 'buy_qty' | 'get_qty' | 'product_ids'>, names: Map<number, string>): string {
  const own = p.product_ids.map((id) => names.get(id) ?? 'item yang sudah dihapus'), few = own.length > 4 ? [...own.slice(0, 3), `${own.length - 3} item lain`] : own
  const what = own.length ? listText(few) : 'semua menu'
  switch (p.type) {
    case 'percent': return `Diskon ${p.value ?? 0}% untuk ${what}.`
    case 'buy_x_get_y': return `Beli ${p.buy_qty ?? 0} gratis ${p.get_qty ?? 0} untuk ${what}. Yang gratis adalah yang termurah.`
    case 'second_cup': return `Cup kedua diskon ${p.value ?? 0}% untuk ${what}. Berlaku pada yang termurah.`
    case 'member_price': return `Potongan ${rp(p.value ?? 0)} per item untuk member: ${what}.`
  }
}
export function promoState(p: Pick<PromoRow, 'active' | 'starts_on' | 'ends_on'>, today: string): Tag {
  return !p.active ? { text: 'Dijeda', tone: '' } : today < p.starts_on ? { text: 'Terjadwal', tone: '' } : today > p.ends_on ? { text: 'Selesai', tone: '' } : { text: 'Berjalan', tone: 'ok' }
}
/** The other promos that can fit the same order at the same time. */
export const promoClash = (p: Pick<PromoRow, 'id' | 'starts_on' | 'ends_on' | 'outlet_id' | 'product_ids'>, all: PromoRow[]): PromoRow[] =>
  all.filter((o) => o.id !== p.id && o.active && o.starts_on <= p.ends_on && p.starts_on <= o.ends_on && (!o.outlet_id || !p.outlet_id || o.outlet_id === p.outlet_id)
    && (!o.product_ids.length || !p.product_ids.length || o.product_ids.some((id) => p.product_ids.includes(id))))

// ---- reports ----

export const numId = (n: number, digits = 0): string => n.toLocaleString('id-ID', { maximumFractionDigits: digits })
/** Rp950.000, Rp1,2 jt, Rp45 jt, Rp2,5 M */
export const shortRp = (n: number): string => (n >= 1e9 ? `Rp${numId(n / 1e9, 1)} M` : n >= 1e6 ? `Rp${numId(n / 1e6, n >= 1e8 ? 0 : 1)} jt` : rp(n))

/** Round steps for the axis, at most five of them. */
export function chartScale(max: number): { step: number; top: number } {
  let step = 50_000
  for (let i = 0; max / step > 5; i++) step *= i % 3 === 2 ? 2.5 : 2 // 50, 100, 200, 500 thousand, 1, 2, 5 million
  return { step, top: Math.max(1, Math.ceil(max / step)) * step }
}
type Day = { day: string; orders: number; revenue: number }
export function perMonth(days: Day[]): Day[] {
  const m = new Map<string, Day>()
  for (const d of days) { const day = d.day.slice(0, 8) + '01', x = m.get(day) ?? { day, orders: 0, revenue: 0 }; m.set(day, { day, orders: x.orders + d.orders, revenue: x.revenue + d.revenue }) }
  return [...m.values()]
}
