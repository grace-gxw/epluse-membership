'use client'
/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation'
import { placeholderImage } from '@/lib/home-data'
import type { MenuItem } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { Price } from './Price'
import { useAddToBag, type MenuCtx } from './useAddToBag'

/** A product tile as it appears under a product page ("Goes well with it", "More ... worth a try"). */
export function ProductTile({ m, k, ctx }: { m: MenuItem; k: number; ctx: MenuCtx }) {
  const router = useRouter()
  const bag = useAddToBag(ctx)
  const href = m.panel ? `/menu/${ctx.outlet}?drink=${m.id}` : `/menu/${ctx.outlet}/${m.id}`
  const open = () => { if (m.panel && !m.available) toast('Sold out today'); else router.push(href) }
  return (
    <div className={`t rv k${k}${m.available ? '' : ' off'}`}>
      <div className="im" role="link" tabIndex={0} aria-label={`Have a look at ${m.name}`} data-cur="View" onClick={open}
        onKeyDown={(e) => { if (e.key === 'Enter') open() }}>
        <img loading="lazy" decoding="async" src={m.img ?? placeholderImage(m.name)} alt={m.name} /><span className="qv">Have a look →</span>
      </div>
      <h3>{m.name}</h3>
      {m.desc && <p className="dz t-d">{m.desc}</p>}
      <div className="pr"><span className="mut"><Price m={m} member={bag.isMember} /></span>
        {m.available
          ? <button className="add" aria-label={`Add ${m.name} to bag`} onClick={() => (m.panel ? router.push(href) : bag.quick(m))}>+</button>
          : <span className="lb">Sold out today</span>}
      </div>
    </div>
  )
}
