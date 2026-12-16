'use client'
import { useRouter } from 'next/navigation'
import { useBag } from '@/lib/bag'

export type OutletName = { id: string; name: string; short_name: string }

/** Shown when the bag holds another outlet's items and the customer adds from a different outlet. */
export function OutletSwitchModal({ outlets }: { outlets: OutletName[] }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  if (!bag.conflict) return null
  const to = bag.conflict
  const from = outlets.find((o) => o.id === bag.outlet)
  return (
    <div className="mo">
      <div className="mb">
        <h2>Switching spots?</h2>
        <p className="mut">Your bag is from {from?.short_name ?? bag.outlet ?? 'another outlet'}. Menus and prices differ there, so we will clear it.</p>
        <button className="btn" onClick={() => { dispatch({ type: 'clear' }); router.push(`/menu/${to}`) }}>Clear and switch</button>{' '}
        <button className="btn al" onClick={() => dispatch({ type: 'dismissConflict' })}>Keep my bag</button>
      </div>
    </div>
  )
}
