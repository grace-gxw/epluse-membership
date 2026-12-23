'use client'
import { useState } from 'react'
import { ItemSheet } from '@/components/menu/ItemSheet'
import { useAddToBag } from '@/components/menu/useAddToBag'
import { Sheet } from '@/components/site/Sheet'
import { Photo } from '@/components/site/ui'
import type { MenuItem } from '@/lib/menu'
import { toast } from '@/lib/toast'
import type { useBagData } from './useBagData'

/** Checkout: what the points that are left buy here. An item with choices opens its panel first. */
export function PointsSheet({ d, onClose }: { d: ReturnType<typeof useBagData>; onClose: () => void }) {
  const here = { outlet: d.bag.outlet ?? '', member: d.ctx?.member ?? null, pts: d.ctx?.pts ?? {} }
  const bag = useAddToBag(here)
  const [item, setItem] = useState<MenuItem | null>(null)
  const add = (m: MenuItem) => {
    if (m.groups.length) { setItem(m); return }
    const problem = bag.redeemOne(m, {})
    if (problem) toast(problem, 3000); else onClose()
  }
  return (
    <Sheet title="Use points" onClose={onClose}>
      <p className="mut">You have {bag.left} points left. They buy whole items.</p>
      <ul>
        {d.ctx?.rewards.map((m) => {
          const can = m.pts <= bag.left
          return <li className="ln1" key={m.id}><Photo src={m.img} /><span><b>{m.name}</b><small>{m.pts} points{!can && `, ${m.pts - bag.left} more to go`}</small></span><button type="button" className="btn sl" disabled={!can} aria-label={`Add ${m.name}`} onClick={() => add(m)}>Add</button></li>
        })}
      </ul>
      {item && <ItemSheet m={item} ctx={here} free onClose={() => setItem(null)} onDone={onClose} />}
    </Sheet>
  )
}
