import { expect, test } from 'vitest'
import { greeting } from '@/lib/greeting'
import { rp } from '@/lib/money'

// UTC instants; Jakarta is UTC+7.
const at = (iso: string) => greeting(new Date(iso))

test('greeting follows the hour in Jakarta, not the server', () => {
  expect(at('2026-12-16T22:50:00Z')).toBe('Morning') // 05:50 WIB
  expect(at('2026-12-16T03:59:00Z')).toBe('Morning') // 10:59 WIB
  expect(at('2026-12-16T04:00:00Z')).toBe('Afternoon') // 11:00 WIB
  expect(at('2026-12-16T07:59:00Z')).toBe('Afternoon') // 14:59 WIB
  expect(at('2026-12-16T08:00:00Z')).toBe('Hey') // 15:00 WIB
  expect(at('2026-12-16T11:59:00Z')).toBe('Hey') // 18:59 WIB
  expect(at('2026-12-16T12:00:00Z')).toBe('Evening') // 19:00 WIB
  expect(at('2026-12-16T16:59:00Z')).toBe('Evening') // 23:59 WIB
  expect(at('2026-12-16T17:00:00Z')).toBe('Morning') // 00:00 WIB the next day
})

test('rp groups thousands with dots', () => {
  expect(rp(0)).toBe('Rp0')
  expect(rp(9000)).toBe('Rp9.000')
  expect(rp(45000)).toBe('Rp45.000')
  expect(rp(1250000)).toBe('Rp1.250.000')
})
