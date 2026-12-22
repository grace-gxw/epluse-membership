import { rp } from './money'
import type { DeskEntry } from './office-data'
import type { Order, OrderStatus } from './orders'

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
}
export const officeError = (code: string): string => (Object.hasOwn(errors, code) ? errors[code] : 'Ada gangguan. Coba lagi.')

/** What was typed as an amount: 84.000, Rp 84,000 and 84000 are the same. Nothing typed is 0. */
export const digits = (s: string): number => Number(s.replace(/\D/g, ''))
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

export function cancelText(o: Pick<Order, 'pickupName' | 'total' | 'pointsUsed' | 'paymentStatus'>): string {
  const back = o.pointsUsed ? `${o.pointsUsed} poin kembali ke ${o.pickupName}.` : ''
  if (!o.total) return `Pesanan ini dibayar dengan poin. ${back}`.trim()
  return `${o.pickupName} ${o.paymentStatus === 'paid' ? `sudah membayar ${rp(o.total)}. Pesanan ini diteruskan ke manajemen untuk refund.` : 'belum membayar, jadi tidak perlu refund.'} ${back}`.trim()
}

// ---- stamp desk ----

const LEDGER: Record<string, string> = {
  welcome: 'Poin selamat datang', order_earn: 'Pesanan di aplikasi', redeem_hold: 'Ditukar di pesanan', redeem_release: 'Poin dari pesanan yang batal', redeem_counter: 'Ditukar di kasir',
  earn_reverse: 'Pesanan di-refund', birthday: 'Hadiah ulang tahun', adjust: 'Koreksi poin', stamp: 'Stamp dari struk', redeem: 'Minuman gratis',
}
export function ledgerText(e: DeskEntry): { what: string; change: string } {
  const n = 'qty' in e ? (e.kind === 'redeem' ? -e.qty : e.qty) : e.points
  return { what: e.kind === 'receipt_earn' && 'receiptNo' in e ? `Struk ${e.receiptNo}` : LEDGER[e.kind] ?? e.kind, change: `${n < 0 ? '−' : '+'}${Math.abs(n)} ${'qty' in e ? 'stamp' : 'poin'}` }
}
