'use client'
import { useRouter } from 'next/navigation'
import { useAddToBag, type MenuCtx } from '@/components/menu/useAddToBag'
import { priceOf, type MenuItem } from '@/lib/menu'
import { rp } from '@/lib/money'

/** Two items with their usual choices, in the bag with one tap. */
export function AddPair({ items, ctx }: { items: MenuItem[]; ctx: MenuCtx }) {
  const router = useRouter()
  const bag = useAddToBag(ctx)
  return <button type="button" className="btn" onClick={() => { if (bag.quickAll(items)) router.push(`/menu/${ctx.outlet}`) }}>Add both, {rp(items.reduce((s, m) => s + priceOf(m, [], false, bag.isMember), 0))}</button>
}
