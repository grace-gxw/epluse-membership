import { expect, test } from 'vitest';
import { tierFor } from '@/lib/tiers';

const T: [string, number][] = [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]];
test('tierFor', () => {
  expect(tierFor(299, T)).toEqual({ name: 'Bronze', next: { name: 'Silver', at: 300 } });
  expect(tierFor(300, T)).toEqual({ name: 'Silver', next: { name: 'Gold', at: 800 } });
  expect(tierFor(1800, T)).toEqual({ name: 'Platinum', next: null });
});
