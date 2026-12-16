'use client'
import { useRouter } from 'next/navigation'
import { useBag } from '@/lib/bag'
import { buildLine, committedPoints, defaultSelection, redeemState, type MenuItem, type Redeem, type Selection } from '@/lib/menu'
import type { BagLine } from '@/lib/pricing'
import { toast } from '@/lib/toast'

/** What the menu pages know about the visitor and the outlet. */
export type MenuCtx = { outlet: string; member: { balance: number } | null; pts: Record<number, number> }

/** Every way a menu page puts something in the bag. Adding from another outlet leaves the bag alone and the layout's modal asks what to do. */
export function useAddToBag(ctx: MenuCtx) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const isMember = !!ctx.member
  const committed = committedPoints(bag.lines, ctx.pts)

  const put = (line: Omit<BagLine, 'key'>, message: string): boolean => {
    const conflict = bag.lines.length > 0 && bag.outlet !== ctx.outlet
    dispatch({ type: 'add', outlet: ctx.outlet, line })
    if (!conflict) toast(message)
    return !conflict
  }

  return {
    isMember,
    redeem: (m: MenuItem): Redeem => redeemState(m.pts, ctx.member, committed),
    /** The one-tap Add on a card. Items that need a choice open their page instead. */
    quick(m: MenuItem): boolean {
      if (!m.available) { toast('Sold out today'); return false }
      const { line, error } = buildLine(m, defaultSelection(m.groups), 1, '', { isMember })
      if (error) { toast('Pick your options first'); router.push(`/menu/${ctx.outlet}/${m.id}`); return false }
      return put(line, 'In the bag · ' + m.name)
    },
    add(m: MenuItem, sel: Selection, qty: number, note: string): string | null {
      const { line, error } = buildLine(m, sel, qty, note, { isMember })
      if (error) return error
      put(line, 'In the bag · ' + m.name)
      return null
    },
    /** Edit from the bag: the line is replaced where it stands. */
    update(key: string, m: MenuItem, sel: Selection, qty: number, note: string): string | null {
      const { line, error } = buildLine(m, sel, qty, note, { isMember })
      if (error) return error
      dispatch({ type: 'replace', key, line })
      toast('Updated · ' + m.name)
      return null
    },
    redeemOne(m: MenuItem, sel: Selection): string | null {
      const r = redeemState(m.pts, ctx.member, committed)
      if (r.kind === 'guest') { toast('Get in first to use points'); return null }
      if (r.kind !== 'ok') { toast(r.kind === 'short' ? `You need ${r.need} more pts for this` : 'This item has no points price yet'); return null }
      const { line, error } = buildLine(m, sel, 1, '', { isMember, free: true })
      if (error) return error
      put(line, `Redeemed · ${m.name} for ${r.pts} pts`)
      return null
    },
    /** A drink with choices opens its panel on the menu. */
    openPanel: (m: MenuItem) => router.push(`/menu/${ctx.outlet}?drink=${m.id}`),
  }
}
