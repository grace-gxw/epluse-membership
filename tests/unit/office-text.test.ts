import { expect, test } from 'vitest'
import { agoText, cancelText, digits, grouped, ledgerText, officeError, orderTag, paidTag, phoneText, refundText } from '@/lib/office-text'
import type { DeskEntry } from '@/lib/office-data'

const NOW = '2026-12-23T07:00:00.000Z'
test.each([['2026-12-23T06:59:40.000Z', 'baru saja'], ['2026-12-23T06:55:00.000Z', '5 menit lalu'], ['2026-12-23T04:58:00.000Z', '2 jam lalu'], ['2026-12-21T06:00:00.000Z', '2 hari lalu'], ['2026-12-23T07:01:00.000Z', 'baru saja']])('%s was %s', (at, text) => {
  expect(agoText(at, NOW)).toBe(text)
})

test('the tag of an order in a list', () => {
  const o = (status: string, refundDue = false) => orderTag({ status, refundDue } as never)
  expect(o('ready')).toEqual({ text: 'Siap diambil', tone: '' })
  expect(o('awaiting_payment').text).toBe('Menunggu bayar')
  expect(o('completed')).toEqual({ text: 'Selesai', tone: 'ok' })
  expect(o('cancelled')).toEqual({ text: 'Dibatalkan', tone: '' })
  expect(o('cancelled', true)).toEqual({ text: 'Perlu refund', tone: 'bad' })
  expect(o('refunded').text).toBe('Sudah refund')
})

test('a card says whether the cashier still has to take money', () => {
  expect(paidTag({ payment: 'gateway', paymentStatus: 'paid' })).toEqual({ text: 'Lunas', tone: 'ok' })
  expect(paidTag({ payment: 'counter', paymentStatus: 'pending' })).toEqual({ text: 'Bayar di kasir', tone: 'due' })
  expect(paidTag({ payment: 'counter', paymentStatus: 'paid' }).text).toBe('Lunas')
  // A bank took a settled payment back: the order cannot be handed out as paid.
  expect(paidTag({ payment: 'gateway', paymentStatus: 'failed' })).toEqual({ text: 'Pembayaran batal', tone: 'bad' })
})

test('cancelling says what happens to the money and the points', () => {
  const o = { pickupName: 'Raka', total: 50000, pointsUsed: 0, paymentStatus: 'paid' }
  expect(cancelText(o)).toBe('Raka sudah membayar Rp50.000. Pesanan ini diteruskan ke manajemen untuk refund.')
  expect(cancelText({ ...o, paymentStatus: 'pending' })).toBe('Raka belum membayar, jadi tidak perlu refund.')
  expect(cancelText({ ...o, total: 0, pointsUsed: 36 })).toBe('Pesanan ini dibayar dengan poin. 36 poin kembali ke Raka.')
  expect(cancelText({ ...o, pointsUsed: 14 })).toBe('Raka sudah membayar Rp50.000. Pesanan ini diteruskan ke manajemen untuk refund. 14 poin kembali ke Raka.')
})

test('the history at the stamp desk', () => {
  const e = (x: object) => ledgerText({ at: NOW, outlet: 'E+E GMP', ...x } as DeskEntry)
  expect(e({ kind: 'receipt_earn', points: 8, receiptNo: 'GMP-1' })).toEqual({ what: 'Struk GMP-1', change: '+8 poin' })
  expect(e({ kind: 'redeem_counter', points: -36, receiptNo: null })).toEqual({ what: 'Ditukar di kasir', change: '−36 poin' })
  expect(e({ kind: 'stamp', qty: 2 })).toEqual({ what: 'Stamp dari struk', change: '+2 stamp' })
  expect(e({ kind: 'redeem', qty: 10 })).toEqual({ what: 'Minuman gratis', change: '−10 stamp' })
  expect(e({ kind: 'adjust', points: 5, receiptNo: null }).what).toBe('Koreksi poin')
})

test('typed amounts', () => {
  expect(['84.000', 'Rp 84,000', '', 'abc'].map(digits)).toEqual([84000, 84000, 0, 0])
  // Copied from a receipt or a bank app: the part behind the comma is cents, not two more digits.
  expect(['84.000,00', '84,000.00', '1.234.567,5 ', '7,5'].map(digits)).toEqual([84000, 84000, 1234567, 7])
  expect(grouped(1234567)).toBe('1.234.567')
})

test('phone numbers', () => {
  expect(['+6281255500123', '+628125550012', '+6591234567', '081255500123'].map(phoneText)).toEqual(['0812 5550 0123', '0812 5550 012', '+6591234567', '0812 5550 0123'])
})

test('errors are Indonesian, unknown ones too', () => {
  expect(officeError('receipt_used')).toMatch(/struk/i)
  for (const code of ['nope', 'toString', '']) expect(officeError(code)).toBe('Ada gangguan. Coba lagi.')
})

test('a refund says where the money goes back, and what happens to the points', () => {
  const o = { pickupName: 'Nadia', total: 84000, payment: 'gateway' as const, outlet: { id: 'gmp', name: 'E+E GMP' }, pointsEarned: 8, pointsUsed: 0, status: 'completed' as const }
  expect(refundText(o)).toBe('Kembalikan Rp84.000 lewat dashboard Midtrans dulu. Setelah ditandai, 8 poin dari pesanan ini ditarik.')
  expect(refundText({ ...o, payment: 'counter', pointsEarned: 0 })).toBe('Kembalikan Rp84.000 ke Nadia di kasir E+E GMP dulu.')
  expect(refundText({ ...o, total: 0, pointsEarned: 0, pointsUsed: 36 })).toBe('Pesanan ini dibayar dengan poin, jadi tidak ada uang yang dikembalikan. Setelah ditandai, 36 poin yang dipakai kembali ke Nadia.')
  // A cancelled order gave the points back when it was cancelled.
  expect(refundText({ ...o, status: 'cancelled', pointsEarned: 0, pointsUsed: 14 })).toBe('Kembalikan Rp84.000 lewat dashboard Midtrans dulu.')
})
