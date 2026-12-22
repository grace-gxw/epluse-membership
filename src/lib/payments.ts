import 'server-only'
import { getStatus, mapStatus } from './midtrans'
import { supabaseAdmin } from './supabase/admin'

/** A payment link lives 15 minutes (snapCreate). After this, one that Midtrans does not know was never opened, and a refused one will not be tried again (apply_payment). */
export const STALE_MS = 20 * 60_000

/**
 * Asks Midtrans what happened to a payment and records it. Safe to call as often as you like: the webhook, the order page and the clean-up all do.
 * 'unknown': Midtrans has nothing yet, because the customer has not picked a way to pay. Throws when Midtrans or the database cannot be reached.
 */
export async function syncPayment(id: string): Promise<'ok' | 'unknown' | 'not_found' | 'amount_mismatch'> {
  const s = await getStatus(id)
  let found: { status: string; amount: number }
  if (s) found = { status: mapStatus(s), amount: Math.round(Number(s.gross_amount)) }
  else {
    const { data, error } = await supabaseAdmin.from('payments').select('amount, created_at').eq('id', id).maybeSingle()
    if (error) throw new Error(error.message)
    if (!data || Date.now() - Date.parse(data.created_at) < STALE_MS) return 'unknown'
    found = { status: 'expired', amount: data.amount }
  }
  const { error } = await supabaseAdmin.rpc('apply_payment', {
    p_payment: id, p_status: found.status, p_amount: found.amount, p_transaction_id: s?.transaction_id ?? null, p_payment_type: s?.payment_type ?? null, p_raw: s && { ...s, masked_card: undefined }, // no part of a card number is kept, as the privacy page says
  })
  if (!error) return 'ok'
  if (error.message === 'amount_mismatch') console.error('midtrans amount_mismatch', id)
  if (error.message === 'amount_mismatch' || error.message === 'not_found') return error.message
  throw new Error(error.message)
}
