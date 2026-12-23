import { memberOff, type MenuItem } from '@/lib/menu'
import { rp } from '@/lib/money'

/** The price on a list. A member sees the member price with the regular one struck through; a guest sees what members pay. */
export function Price({ m, member }: { m: Pick<MenuItem, 'price' | 'memberDiscount'>; member: boolean }) {
  const off = memberOff(m)
  if (!off) return <span className="pr">{rp(m.price)}</span>
  return member
    ? <span className="pr"><s>{rp(m.price)}</s>{rp(m.price - off)}<small>Member price</small></span>
    : <span className="pr">{rp(m.price)}<small>Members pay {rp(m.price - off)}</small></span>
}
