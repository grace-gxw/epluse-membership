'use client'
import { useBag } from '@/lib/bag'
import { buildLine, committedPoints, defaultSelection, redeemState, type MenuItem, type Redeem, type Selection } from '@/lib/menu'
import type { BagLine } from '@/lib/pricing'
import { toast } from '@/lib/toast'

/** What the menu knows about the visitor and the outlet. `pts`: points price of every item that has one. */
export type MenuCtx = { outlet: string; member: { balance: number } | null; pts: Record<number, number> }
type Line = Omit<BagLine, 'key'>

/** Every way to put something in the bag. Adding from another outlet leaves the bag alone, and the layout asks what to do. */
export function useAddToBag(ctx: MenuCtx) {
  const [bag, dispatch] = useBag()
  const isMember = !!ctx.member
  const committed = committedPoints(bag.lines, ctx.pts)

  /** False when the bag belongs to another outlet. */
  const put = (lines: Line[], message: string): boolean => {
    const conflict = bag.lines.length > 0 && bag.outlet !== ctx.outlet
    for (const line of lines) dispatch({ type: 'add', outlet: ctx.outlet, line })
    if (!conflict) toast(message)
    return !conflict
  }
  const usual = (m: MenuItem) => buildLine(m, defaultSelection(m.groups), 1, '', { isMember })

  return {
    isMember,
    /** Points not yet spent on free items in the bag. */
    left: (ctx.member?.balance ?? 0) - committed,
    redeem: (m: MenuItem): Redeem => redeemState(m.pts, ctx.member, committed),
    /** One tap: only for what has no choices to make. */
    canQuick: (m: MenuItem): boolean => m.available && !usual(m).error,
    /** Several items with their usual choices. */
    quickAll: (items: MenuItem[]): boolean => put(items.map((m) => usual(m).line), items.length > 1 ? 'Both are in your bag' : `${items[0].name} is in your bag`),
    /** Adds the item, and `extra` with its usual choices. Returns what is still missing, or null. */
    add(m: MenuItem, sel: Selection, qty: number, note: string, extra?: MenuItem): string | null {
      const { line, error } = buildLine(m, sel, qty, note, { isMember })
      if (error) return error
      put(extra ? [line, usual(extra).line] : [line], extra ? 'Both are in your bag' : `${m.name} is in your bag`)
      return null
    },
    /** The line is replaced where it stands. */
    update(key: string, m: MenuItem, sel: Selection, qty: number, note: string): string | null {
      const { line, error } = buildLine(m, sel, qty, note, { isMember })
      if (error) return error
      dispatch({ type: 'replace', key, line })
      toast(`${m.name} is changed`)
      return null
    },
    /** One item, paid with points. */
    redeemOne(m: MenuItem, sel: Selection, note = ''): string | null {
      const r = redeemState(m.pts, ctx.member, committed)
      if (r.kind !== 'ok') return r.kind === 'short' ? `You need ${r.need} more points for this` : 'This item has no points price'
      const { line, error } = buildLine(m, sel, 1, note, { isMember, free: true })
      if (error) return error
      put([line], `${m.name} is in your bag for ${r.pts} points`)
      return null
    },
  }
}
