import { STALE_MS, syncPayment } from '@/lib/payments'
import { supabaseAdmin } from '@/lib/supabase/admin'

/**
 * Ends orders that were never paid, so their points come back. Midtrans sends nothing when the payment page was never used,
 * and a notification can get lost. Vercel calls this every ten minutes (vercel.json) with CRON_SECRET.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('unauthorized', { status: 401 })
  const { data, error } = await supabaseAdmin.from('payments').select('id').eq('status', 'pending')
    .lt('created_at', new Date(Date.now() - STALE_MS).toISOString()).order('created_at').limit(100)
  if (error) return Response.json({ error: error.message }, { status: 500 })
  let failed = 0
  for (const { id } of data) {
    try { await syncPayment(id) } catch (e) { failed++; console.error('expire-orders', id, e) }
  }
  return Response.json({ checked: data.length, failed })
}
