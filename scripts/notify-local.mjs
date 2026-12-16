// Usage: node --env-file=.env.local scripts/notify-local.mjs <paymentId> <statusCode> <grossAmount>
import { createHash } from 'node:crypto'

const [orderId, statusCode, grossAmount] = process.argv.slice(2)
const key = process.env.MIDTRANS_SERVER_KEY
if (!orderId || !statusCode || !grossAmount || !key) {
  console.error('usage: notify-local.mjs <paymentId> <statusCode> <grossAmount> (needs MIDTRANS_SERVER_KEY)')
  process.exit(1)
}
const signature_key = createHash('sha512').update(orderId + statusCode + grossAmount + key).digest('hex')
const res = await fetch('http://localhost:3000/api/payments/midtrans/notify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ order_id: orderId, status_code: statusCode, gross_amount: grossAmount, signature_key }),
})
console.log(res.status, await res.text())
