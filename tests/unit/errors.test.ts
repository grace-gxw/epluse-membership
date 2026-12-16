import { expect, test } from 'vitest'
import { errorMessage } from '@/lib/errors'

test('known codes map to messages', () => {
  expect(errorMessage('receipt_used')).toBe('This receipt has already been used.')
  expect(errorMessage('insufficient_points')).toBe('Not enough points for this.')
})
test('unknown codes fall back', () => {
  expect(errorMessage('something_else')).toBe('Something went wrong. Try again.')
  expect(errorMessage('toString')).toBe('Something went wrong. Try again.')
})
test('every SQL and prepareOrder code has its own message', () => {
  const codes = ['forbidden', 'receipt_used', 'invalid_receipt', 'invalid_amount', 'invalid_drinks', 'nothing_to_save', 'not_enough_stamps',
    'insufficient_points', 'not_redeemable', 'already_confirmed', 'not_birthday_month', 'already_claimed', 'invalid_transition', 'amount_mismatch',
    'closed', 'bad_slot', 'bad_phone', 'bad_options', 'changed', 'login', 'bad_request', 'payment_unavailable']
  for (const c of codes) expect(errorMessage(c), c).not.toBe(errorMessage('x'))
})
