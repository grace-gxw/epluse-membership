import { describe, expect, test } from 'vitest';
import { pointsEarned, pointsPrice, priceBag, unitPrice, type BagLine, type CatalogueItem } from '@/lib/pricing';

const latte: CatalogueItem = { id: 2003, name: 'Latte', price: 42000, available: true, archived: false, orderable: true, ingredientCost: 13500, memberDiscount: 5000 };
const oat = [{ group: 'Milk', choice: 'Oat Milk', price: 9000 }];
const items = (...l: CatalogueItem[]) => new Map(l.map((i) => [i.id, i]));
const line = (o: Partial<BagLine> = {}): BagLine => ({ key: 'k', productId: 2003, qty: 1, options: [], note: '', free: false, seenUnitPrice: 42000, ...o });
const s = { fee: 0, divisor: 300, isMember: false, promos: [] };

describe('pricing', () => {
  test('pointsEarned', () => {
    expect(pointsEarned(87000, 0, 10000)).toBe(8);
    expect(pointsEarned(52000, 2000, 10000)).toBe(5);
    expect(pointsEarned(9999, 0, 10000)).toBe(0);
  });
  test('pointsPrice', () => {
    expect(pointsPrice(13500, 300)).toBe(45);
    expect(pointsPrice(13600, 300)).toBe(45); // 45.3: the nearest whole point
    expect(pointsPrice(13700, 300)).toBe(46);
    expect(pointsPrice(100, 300)).toBe(1);
    expect(pointsPrice(null, 300)).toBeNull();
    expect(pointsPrice(0, 300)).toBeNull();
  });
  test('unitPrice', () => {
    expect(unitPrice(latte, oat, false, true)).toBe(46000);
    expect(unitPrice(latte, oat, false, false)).toBe(51000);
    expect(unitPrice(latte, oat, true, true)).toBe(9000);
  });
  test('unitPrice never goes below the options price', () => {
    expect(unitPrice({ ...latte, memberDiscount: 99000 }, oat, false, true)).toBe(9000);
  });
  test('priceBag totals for a member', () => {
    const r = priceBag([line({ qty: 2, options: oat, seenUnitPrice: 46000 })], items(latte), { ...s, fee: 1000, isMember: true });
    expect(r.subtotal).toBe(102000);
    expect(r.memberDiscount).toBe(10000);
    expect(r.fee).toBe(1000);
    expect(r.total).toBe(93000);
    expect(r.lines[0].unitPrice).toBe(46000);
    expect(r.notices).toEqual([]);
  });
  test('priceBag free line costs points, no discount', () => {
    const r = priceBag([line({ free: true, seenUnitPrice: 0, qty: 2 })], items(latte), { ...s, isMember: true });
    expect(r.pointsUsed).toBe(90);
    expect(r.lines[0].pointsCost).toBe(45);
    expect(r.total).toBe(0);
    expect(r.memberDiscount).toBe(0);
  });
  test('priceBag price_changed', () => {
    const r = priceBag([line({ seenUnitPrice: 40000 })], items(latte), s);
    expect(r.notices).toEqual([{ kind: 'price_changed', productId: 2003, name: 'Latte', from: 40000, to: 42000 }]);
  });
  test('priceBag removed (missing and archived)', () => {
    const r = priceBag([line()], items({ ...latte, archived: true }), { ...s, fee: 2000 });
    expect(r.notices).toEqual([{ kind: 'removed', productId: 2003, name: 'Latte' }]);
    expect(r.lines).toEqual([]);
    expect(r.fee).toBe(0);
    expect(r.total).toBe(0);
    expect(priceBag([line()], items(), s).notices[0].kind).toBe('removed');
  });
  test('priceBag sold_out keeps line', () => {
    const r = priceBag([line()], items({ ...latte, available: false }), s);
    expect(r.notices).toEqual([{ kind: 'sold_out', productId: 2003, name: 'Latte' }]);
    expect(r.lines).toHaveLength(1);
  });
  test('priceBag not_redeemable drops free line', () => {
    const r = priceBag([line({ free: true, seenUnitPrice: 0 })], items({ ...latte, ingredientCost: null }), s);
    expect(r.notices[0].kind).toBe('not_redeemable');
    expect(r.lines).toEqual([]);
  });
});
