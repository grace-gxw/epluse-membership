import { z } from 'zod'
import { getStatus, mapStatus, verifySignature } from '@/lib/midtrans'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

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
  if (!verifySignature(n, process.env.MIDTRANS_SERVER_KEY!)) return new Response('forbidden', { status: 403 })

  try {
    // Trust Midtrans' own status API, not the notification body.
    const s = await getStatus(n.order_id)
    const { error } = await supabaseAdmin.rpc('apply_payment', {
      p_payment: n.order_id,
      p_status: mapStatus(s),
      p_amount: Math.round(Number(s.gross_amount)),
      p_transaction_id: s.transaction_id,
      p_payment_type: s.payment_type,
      p_raw: s,
    })
    if (!error) return new Response('ok')
    if (error.message === 'amount_mismatch') {
      console.error('midtrans amount_mismatch', n.order_id)
      return new Response('ok')
    }
    if (error.message === 'not_found') return new Response('not found', { status: 404 })
    console.error('apply_payment failed', n.order_id, error.message)
  } catch (e) {
    console.error('midtrans notify failed', n.order_id, e)
  }
  return new Response('error', { status: 500 })
}
