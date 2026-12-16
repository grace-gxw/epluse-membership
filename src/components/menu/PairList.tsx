import type { MenuItem } from '@/lib/menu'
import { ProductTile } from './ProductTile'
import type { MenuCtx } from './useAddToBag'

/** A heading and a row of tiles under a product page. */
export function PairList({ title, items, ctx }: { title: string; items: MenuItem[]; ctx: MenuCtx }) {
  if (!items.length) return null
  return (
    <>
      <div className="lb" style={{ margin: '90px 0 20px' }}>{title}</div>
      <div className="pgd">{items.map((m, i) => <ProductTile key={m.id} m={m} k={i ? 3 : 0} ctx={ctx} />)}</div>
    </>
  )
}
