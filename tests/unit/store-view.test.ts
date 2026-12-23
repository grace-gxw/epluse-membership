import { expect, test } from 'vitest'
import { idList } from '@/lib/device'
import { closedText, hoursText, waitMinutes } from '@/lib/store-view'

const h = { openTime: '08:00:00', closeTime: '22:00:00', slotMinutes: 15, leadMinutes: 20 }

test('the wait is the outlet’s own time plus a minute per drink; without a queue only its own time', () => {
  expect(waitMinutes(20, 5)).toBe(25)
  expect(waitMinutes(20, 0)).toBe(20)
  expect(waitMinutes(20, null)).toBe(20)
})
test('closed says when it opens, in Jakarta', () => {
  expect(closedText(h, new Date('2026-12-23T03:00:00Z'))).toBeNull() // 10:00
  expect(closedText(h, new Date('2026-12-23T16:00:00Z'))).toBe('Closed now, opens at 08:00') // 23:00
  expect(closedText({ ...h, openTime: null, closeTime: null }, new Date())).toBeNull()
})
test('hours appear only when they are filled in', () => {
  expect(hoursText(h)).toBe('Open 08:00 to 22:00')
  expect(hoursText({ openTime: null, closeTime: null })).toBeNull()
})
test('remembered favourites keep only outlets that exist', () => {
  expect(idList('tri.nope.gmp', ['gmp', 'tri'])).toEqual(['tri', 'gmp'])
  expect(idList(undefined, ['gmp'])).toEqual([])
})
