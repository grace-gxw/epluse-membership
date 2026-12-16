import { describe, expect, test } from 'vitest';
import { isOpen, pickupSlots } from '@/lib/slots';

const h = { openTime: '08:00', closeTime: '22:00', slotMinutes: 15, leadMinutes: 20 };

describe('slots', () => {
  test('slots from 10:00 WIB', () => {
    const r = pickupSlots(new Date('2026-12-16T03:00:00Z'), h);
    expect(r.asap).toBe(true);
    expect(r.slots[0]).toBe('2026-12-16T10:30:00+07:00');
    expect(r.slots).toHaveLength(12);
    expect(r.slots[11]).toBe('2026-12-16T13:15:00+07:00');
  });
  test('near close', () => {
    expect(pickupSlots(new Date('2026-12-16T14:50:00Z'), h)).toEqual({ asap: true, slots: [] });
  });
  test('closed at 05:50 WIB on a UTC server', () => {
    expect(isOpen(new Date('2026-12-15T22:50:00Z'), h)).toBe(false);
    expect(pickupSlots(new Date('2026-12-15T22:50:00Z'), h)).toEqual({ asap: false, slots: [] });
  });
  test('open boundaries are [open, close)', () => {
    expect(isOpen(new Date('2026-12-16T01:00:00Z'), h)).toBe(true);
    expect(isOpen(new Date('2026-12-16T15:00:00Z'), h)).toBe(false);
  });
  test('always open', () => {
    const a = { ...h, openTime: null, closeTime: null };
    expect(isOpen(new Date('2026-12-15T22:50:00Z'), a)).toBe(true);
    expect(pickupSlots(new Date('2026-12-16T03:00:00Z'), a).slots).toHaveLength(12);
  });
  test('slots do not roll into the next day', () => {
    const a = { ...h, openTime: null, closeTime: null };
    const r = pickupSlots(new Date('2026-12-16T16:10:00Z'), a); // 23:10 WIB
    expect(r.slots.every((s) => s.startsWith('2026-12-16'))).toBe(true);
    expect(r.slots).toEqual(['2026-12-16T23:30:00+07:00', '2026-12-16T23:45:00+07:00']);
  });
});
