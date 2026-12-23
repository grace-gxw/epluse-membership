import { expect, test } from 'vitest'
import { rp } from '@/lib/money'

test('rp groups thousands with dots', () => {
  expect(rp(0)).toBe('Rp0')
  expect(rp(9000)).toBe('Rp9.000')
  expect(rp(45000)).toBe('Rp45.000')
  expect(rp(1250000)).toBe('Rp1.250.000')
})
