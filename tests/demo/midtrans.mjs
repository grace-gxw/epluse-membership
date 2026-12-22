// Preloaded into the demo's Next.js server: what it wants to send to Midtrans goes to the stand-in instead.
const real = globalThis.fetch
globalThis.fetch = (input, init) => {
  const url = String(input instanceof Request ? input.url : input)
  return /^https:\/\/(app|api)(\.sandbox)?\.midtrans\.com\//.test(url)
    ? real(url.replace(/^https:\/\/[^/]+/, process.env.NEXT_PUBLIC_SUPABASE_URL + '/midtrans'), init) : real(input, init)
}
