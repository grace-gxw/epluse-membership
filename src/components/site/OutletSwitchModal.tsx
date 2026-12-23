'use client'
import { useRouter } from 'next/navigation'
import { useBag } from '@/lib/bag'
import { Ask } from './Sheet'

export type OutletName = { id: string; name: string }

/** Shown when the bag holds one outlet's items and the customer goes on at another. */
export function OutletSwitchModal({ outlets }: { outlets: OutletName[] }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const to = bag.conflict
  if (!to) return null
  const name = (id: string | null) => outlets.find((o) => o.id === id)?.name ?? 'another outlet'
  return (
    <Ask title="Switching spots?" text={`Your bag is from ${name(bag.outlet)}. Menus and prices differ at ${name(to)}, so we will empty it.`} yes="Empty it and switch" no="Keep my bag"
      onYes={() => { dispatch({ type: 'clear' }); router.push(`/menu/${to}`) }} onNo={() => dispatch({ type: 'dismissConflict' })} />
  )
}
