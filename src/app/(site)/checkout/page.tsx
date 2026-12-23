import { redirect } from 'next/navigation'
import { CheckoutForm } from '@/components/checkout/CheckoutForm'
import { getMember } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'

export const metadata = { title: 'Your order · E+E' }

/** A guest sees the whole order too, and signs in to place it. */
export default async function CheckoutPage() {
  const g = await getMember()
  if (g.kind === 'needs_profile') redirect('/join/profile?next=/checkout')
  return <CheckoutForm fileMode={fileMode} profile={g.kind === 'member' ? { name: g.member.name, phone: g.member.phone } : null} />
}
