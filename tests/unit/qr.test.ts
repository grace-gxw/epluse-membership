import { expect, test } from 'vitest';
import { memberQr, parseQr, redemptionQr } from '@/lib/qr';

test('qr', () => {
  expect(memberQr('EE-AB12-CD34')).toBe('EECARD1:EE-AB12-CD34');
  expect(parseQr(memberQr('EE-AB12-CD34'))).toEqual({ code: 'EE-AB12-CD34' });
  expect(parseQr(redemptionQr('EE-AB12-CD34', 'r1'))).toEqual({ code: 'EE-AB12-CD34', requestId: 'r1' });
  expect(parseQr('hello')).toBeNull();
});
