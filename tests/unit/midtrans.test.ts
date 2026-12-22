import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const rpc = vi.fn()
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: { rpc: (...a: unknown[]) => rpc(...a) } }))

import { mapStatus, verifySignature } from '@/lib/midtrans'
import { POST } from '@/app/api/payments/midtrans/notify/route'

const key = 'SB-Mid-server-test'
const sign = (id: string, code: string, amt: string) =>
  createHash('sha512').update(id + code + amt + key).digest('hex')
const sig = sign('3f1b2c4e-5a6d-4e8f-9a0b-1c2d3e4f5a6b', '200', '87000.00')

const req = (body: unknown) =>
  new Request('http://x/api/payments/midtrans/notify', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const note = (over: Record<string, string> = {}) => ({
  order_id: '3f1b2c4e-5a6d-4e8f-9a0b-1c2d3e4f5a6b', status_code: '200', gross_amount: '87000.00', signature_key: sig, ...over,
})

beforeEach(() => {
  process.env.MIDTRANS_SERVER_KEY = key
  rpc.mockReset()
  rpc.mockResolvedValue({ data: {}, error: null })
  vi.stubGlobal('fetch', vi.fn(async () =>
    Response.json({ transaction_status: 'settlement', gross_amount: '87000.00', transaction_id: 'tx-1', payment_type: 'qris' })))
})
afterEach(() => vi.unstubAllGlobals())

test('verifySignature', () => {
  expect(verifySignature(note(), key)).toBe(true)
  expect(verifySignature(note({ gross_amount: '86000.00' }), key)).toBe(false)
  expect(verifySignature(note({ signature_key: 'abc' }), key)).toBe(false)
})

test('mapStatus', () => {
  expect(mapStatus({ transaction_status: 'capture', fraud_status: 'accept' })).toBe('paid')
  expect(mapStatus({ transaction_status: 'capture', fraud_status: 'challenge' })).toBe('pending')
  expect(mapStatus({ transaction_status: 'settlement' })).toBe('paid')
  expect(mapStatus({ transaction_status: 'deny' })).toBe('failed')
  expect(mapStatus({ transaction_status: 'expire' })).toBe('expired')
  expect(mapStatus({ transaction_status: 'partial_refund' })).toBe('refunded')
  expect(mapStatus({ transaction_status: 'weird' })).toBe('pending')
})

test('bad signature -> 403, rpc not called', async () => {
  const res = await POST(req(note({ signature_key: 'bad' })))
  expect(res.status).toBe(403)
  expect(rpc).not.toHaveBeenCalled()
})

test('invalid body -> 400', async () => {
  expect((await POST(req('not json'))).status).toBe(400)
  expect((await POST(req({ order_id: 'x' }))).status).toBe(400)
})

test('valid settlement -> apply_payment, 200', async () => {
  const res = await POST(req(note()))
  expect(res.status).toBe(200)
  expect(rpc).toHaveBeenCalledWith('apply_payment', expect.objectContaining({
    p_payment: '3f1b2c4e-5a6d-4e8f-9a0b-1c2d3e4f5a6b', p_status: 'paid', p_amount: 87000, p_transaction_id: 'tx-1', p_payment_type: 'qris',
  }))
})

test('amount_mismatch -> 200 and console.error', async () => {
  const err = vi.spyOn(console, 'error').mockImplementation(() => {})
  rpc.mockResolvedValue({ data: null, error: { message: 'amount_mismatch' } })
  expect((await POST(req(note()))).status).toBe(200)
  expect(err).toHaveBeenCalled()
  err.mockRestore()
})

test('not_found -> 404', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'not_found' } })
  expect((await POST(req(note()))).status).toBe(404)
})

test('other rpc error -> 503, so Midtrans tries again', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'boom' } })
  expect((await POST(req(note()))).status).toBe(503)
})

test('getStatus failure -> 503', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 502 })))
  expect((await POST(req(note()))).status).toBe(503)
  expect(rpc).not.toHaveBeenCalled()
})
