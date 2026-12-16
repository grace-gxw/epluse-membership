import { rp } from '@/lib/money'
import { memberOff, type MenuItem } from '@/lib/menu'

/** The price on a card or tile: the member price replaces the regular one, which is struck through. */
export function Price({ m, member }: { m: Pick<MenuItem, 'price' | 'memberDiscount'>; member: boolean }) {
  const off = memberOff(m)
  if (!off) return <>{rp(m.price)}</>
  return <><s>{rp(m.price)}</s> {rp(m.price - off)} <em className="c-mp">{member ? 'Your member price' : 'Member price'}</em></>
}
