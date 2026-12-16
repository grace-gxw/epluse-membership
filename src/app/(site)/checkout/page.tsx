import { CheckoutForm } from '@/components/checkout/CheckoutForm'
import { requireMember } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'

export default async function CheckoutPage() {
  // Without a database there are no members: the page shows the whole checkout to a guest and Place order stays off.
  if (fileMode) return <CheckoutForm fileMode profile={null} />
  const m = await requireMember('/checkout')
  return <CheckoutForm fileMode={false} profile={{ name: m.name, phone: m.phone, code: m.code }} />
}
