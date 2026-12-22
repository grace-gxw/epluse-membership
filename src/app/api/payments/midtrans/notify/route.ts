import { z } from 'zod'
import { verifySignature } from '@/lib/midtrans'
import { syncPayment } from '@/lib/payments'

const Body = z.object({
  order_id: z.string(),
  status_code: z.string(),
  gross_amount: z.string(),
  signature_key: z.string(),
})

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return new Response('bad request', { status: 400 })
  const n = parsed.data
  const key = process.env.MIDTRANS_SERVER_KEY
  if (!key || !verifySignature(n, key)) return new Response('forbidden', { status: 403 })
  // Every payment of ours has a uuid. Anything else is the test button in the Midtrans dashboard.
  if (!z.uuid().safeParse(n.order_id).success) return new Response('ignored')

  try {
    // Trust Midtrans' own status API, not the notification body.
    const r = await syncPayment(n.order_id)
    if (r === 'not_found') return new Response('not found', { status: 404 })
    if (r !== 'unknown') return new Response('ok')
    console.error('midtrans notify: no status yet', n.order_id)
  } catch (e) {
    console.error('midtrans notify failed', n.order_id, e)
  }
  // Midtrans repeats a 503 more often than a 500.
  return new Response('try again', { status: 503 })
}
