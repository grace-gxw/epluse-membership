import { expect, test } from 'vitest';
import { isPickupPhone, normalizePhone } from '@/lib/phone';

test('normalizePhone', () => {
  for (const s of ['0812-3456 7890', '6281234567890', '+62 812 3456 7890', '(0812) 3456.7890']) expect(normalizePhone(s)).toBe('+6281234567890');
  expect(normalizePhone('812345')).toBeNull();
  expect(normalizePhone('+1 415 555 0100')).toBe('+14155550100');
  expect(normalizePhone('+1234567890123456')).toBeNull();
});
test('isPickupPhone', () => {
  expect(isPickupPhone('0812 3456 7890')).toBe(true);
  expect(isPickupPhone('12ab')).toBe(false);
});
