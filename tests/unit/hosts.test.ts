import { expect, test } from 'vitest'
import { moveTo, siteUrl } from '@/lib/hosts'

const D = 'ee.test'

test('without a domain everything stays on one address', () => {
  for (const p of ['/', '/home', '/menu/gmp', '/staff/orders', '/office/reports']) expect(moveTo('localhost:3000', p, '')).toBeNull()
  expect(siteUrl('app', undefined, '')).toBe('/home')
  expect(siteUrl('office', '/office/promos', '')).toBe('/office/promos')
})

test('a sub-address opens at its own first page', () => {
  for (const d of ['', D]) expect(['app', 'staff', 'office'].map((s) => moveTo(`${s}.${d || 'localhost:3000'}`, '/', d))).toEqual(['/home', '/staff', '/office'])
})

test('with a domain every page has one address', () => {
  expect(moveTo(D, '/', D)).toBeNull()
  expect(moveTo(D, '/menu/gmp', D)).toBe('https://app.ee.test/menu/gmp')
  expect(moveTo('www.ee.test', '/home', D)).toBe('https://app.ee.test/home')
  expect(moveTo('app.ee.test', '/office/reports', D)).toBe('https://office.ee.test/office/reports')
  expect(moveTo('office.ee.test', '/staff', D)).toBe('https://staff.ee.test/staff')
  expect(moveTo('staff.ee.test', '/staff/orders', D)).toBeNull()
  expect(moveTo(D, '/staffroom', D)).toBe('https://app.ee.test/staffroom')
})

test('files, payment notices and other hosts are left alone', () => {
  expect(moveTo(D, '/api/payments/midtrans/notify', D)).toBeNull()
  expect(moveTo(D, '/robots.txt', D)).toBeNull()
  expect(moveTo('ee-git-branch.vercel.app', '/menu/gmp', D)).toBeNull()
  expect(moveTo('fake-ee.test', '/menu/gmp', D)).toBeNull()
})

test('links between the parts', () => {
  expect(siteUrl('web', undefined, D)).toBe('https://ee.test/')
  expect(siteUrl('app', undefined, D)).toBe('https://app.ee.test/home')
  expect(siteUrl('app', '/home', 'localhost:3100')).toBe('http://app.localhost:3100/home')
})
