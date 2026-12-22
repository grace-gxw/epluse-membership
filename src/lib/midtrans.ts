import 'server-only'
import { createHash, timingSafeEqual } from 'node:crypto'

export type PayStatus = 'paid' | 'pending' | 'failed' | 'expired' | 'refunded'

const prod = () => process.env.MIDTRANS_IS_PRODUCTION === 'true'
const snapUrl = () => (prod() ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com') + '/snap/v1/transactions'
const apiUrl = (id: string) =>
  (prod() ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com') + `/v2/${encodeURIComponent(id)}/status`
const auth = () => 'Basic ' + Buffer.from(process.env.MIDTRANS_SERVER_KEY + ':').toString('base64')

export async function snapCreate(i: { paymentId: string; amount: number; name: string; phone: string; finishUrl: string }) {
  const res = await fetch(snapUrl(), {
    method: 'POST',
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: auth(), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      transaction_details: { order_id: i.paymentId, gross_amount: i.amount },
      customer_details: { first_name: i.name, phone: i.phone },
      expiry: { unit: 'minute', duration: 15 },
      callbacks: { finish: i.finishUrl },
    }),
  })
  if (!res.ok) throw new Error(`midtrans snap ${res.status}`)
  const j = (await res.json()) as { token: string; redirect_url: string }
  return { token: j.token, redirectUrl: j.redirect_url }
}

export function verifySignature(
  n: { order_id: string; status_code: string; gross_amount: string; signature_key: string },
  serverKey: string,
): boolean {
  const want = Buffer.from(createHash('sha512').update(n.order_id + n.status_code + n.gross_amount + serverKey).digest('hex'))
  const got = Buffer.from(n.signature_key)
  return want.length === got.length && timingSafeEqual(want, got)
}

export type MidtransStatus = { transaction_status: string; fraud_status?: string; gross_amount: string; transaction_id?: string; payment_type?: string; masked_card?: string }

/** Null when Midtrans has no such transaction: the link was made, but the customer never picked a way to pay. */
export async function getStatus(paymentId: string): Promise<MidtransStatus | null> {
  const res = await fetch(apiUrl(paymentId), { headers: { Authorization: auth(), Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) })
  // "Not found" is written in the body, and the HTTP status may still be 200.
  const body = (await res.json().catch(() => null)) as (Partial<MidtransStatus> & { status_code?: string }) | null
  if (res.status === 404 || body?.status_code === '404') return null
  if (!res.ok || !body?.transaction_status || !body.gross_amount) throw new Error(`midtrans status ${res.status} ${body?.status_code ?? ''}`)
  return body as MidtransStatus
}

export function mapStatus(s: { transaction_status: string; fraud_status?: string }): PayStatus {
  switch (s.transaction_status) {
    case 'settlement': return 'paid'
    case 'capture': return s.fraud_status === 'accept' ? 'paid' : 'pending'
    case 'deny': case 'cancel': case 'failure': return 'failed'
    case 'expire': return 'expired'
    case 'refund': case 'partial_refund': return 'refunded'
    default: return 'pending'
  }
}
