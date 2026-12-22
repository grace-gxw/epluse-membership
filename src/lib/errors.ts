const messages: Record<string, string> = {
  ordering_unavailable: 'Ordering opens soon.',
  login: 'Please sign in to place an order.',
  bad_request: 'Something is wrong with your order. Check it and try again.',
  closed: 'This outlet is closed right now.',
  bad_slot: 'That pickup time is no longer available. Pick another.',
  bad_phone: 'Enter a valid phone number for pickup.',
  bad_options: 'Check the options on your drinks.',
  changed: 'Something in your bag changed. Review it and try again.',
  payment_unavailable: 'We could not start the payment. Try again in a moment.',
  forbidden: 'You are not allowed to do this.',
  receipt_used: 'This receipt has already been used.',
  invalid_receipt: 'That receipt number does not look right.',
  invalid_amount: 'That amount is not valid.',
  invalid_drinks: 'That number of drinks is not valid.',
  nothing_to_save: 'There is nothing to save for this receipt.',
  not_enough_stamps: 'Not enough stamps yet.',
  insufficient_points: 'Not enough points for this.',
  not_redeemable: 'This item cannot be redeemed with points.',
  already_confirmed: 'This was already confirmed.',
  not_birthday_month: 'Your birthday reward is only available in your birthday month.',
  already_claimed: 'You have already claimed this.',
  invalid_transition: 'This order cannot move to that status.',
  amount_mismatch: 'The payment amount does not match the order.',
  cannot_cancel: 'This order is already paid or being made, so it can no longer be cancelled here. Ask at the counter.',
  not_paid: 'This order is not paid yet.',
  not_found: 'We could not find that.',
  bad_profile: 'Check your name, email and birthday.',
  phone_taken: 'This phone number already belongs to another member.',
  phone_required: 'This account has no phone number.',
  request_expired: 'This code is too old. Make a new one.',
  open_orders: 'This member still has an open order.',
  name_taken: 'That name is already used.',
  note_required: 'Add a reason.',
  category_not_empty: 'Move the items out of this category first.',
  bad_file: 'Use a WebP, PNG or JPEG picture of at most 2 MB.',
  email_taken: 'This email already has an account.',
  own_account: 'You cannot switch off or demote your own account.',
}

/** What a server action answers. */
export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

/** Turns a database error into an answer. Our functions raise a known code; anything else is logged and stays on the server. */
export function failed(e: { message: string; code?: string }): { ok: false; error: string } {
  if (Object.hasOwn(messages, e.message)) return { ok: false, error: e.message }
  console.error('database error', e.code, e.message)
  return { ok: false, error: 'unknown' }
}

export function errorMessage(code: string): string {
  return Object.hasOwn(messages, code) ? messages[code] : 'Something went wrong. Try again.'
}
