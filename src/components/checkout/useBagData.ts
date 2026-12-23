'use client'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { bagContext, type BagContext } from '@/app/(site)/bag/actions'
import { priceBagAction } from '@/app/(site)/checkout/actions'
import { useBag } from '@/lib/bag'
import { localTotals, noticeText, splitNotices } from '@/lib/checkout'
import { errorMessage } from '@/lib/errors'
import { lineProblem } from '@/lib/menu'
import type { BagLine, Notice } from '@/lib/pricing'

type Priced = Awaited<ReturnType<typeof priceBagAction>>
const noop = () => () => {}
/** Changes the customer has not read in the bag yet. They go along from the menu to checkout. */
let unread: Notice[] = []

/** False while the server renders and during hydration, when the bag in storage is not known yet. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false)

/** The bag with everything the bag and checkout pages need around it: item details, server prices, and the notices pricing raises. */
export function useBagData() {
  const [bag, dispatch] = useBag()
  const hydrated = useHydrated()
  const [ctx, setCtx] = useState<BagContext | null>(null)
  const [priced, setPriced] = useState<{ sig: string; data: Priced } | null>(null)
  const [changes, setChanges] = useState<Notice[]>(() => unread)
  const [failed, setFailed] = useState(false)
  const [again, setAgain] = useState(0)

  const outlet = bag.outlet
  const tell = useCallback((ns: Notice[]) => setChanges((c) => (unread = [...c, ...ns])), [])
  const ids = useMemo(() => [...new Set(bag.lines.map((l) => l.productId))].sort((a, b) => a - b), [bag.lines])
  const idsSig = ids.join(',')
  const sig = outlet ? outlet + '|' + JSON.stringify(bag.lines) : ''

  useEffect(() => {
    if (!outlet || !ids.length) return
    let live = true
    bagContext({ outlet, productIds: ids })
      .then((d) => { if (live) { setCtx(d); setFailed(false) } })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
    // ids is derived from idsSig
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet, idsSig, again])

  useEffect(() => {
    if (!outlet || !bag.lines.length) return
    let live = true
    priceBagAction({ outlet, lines: bag.lines })
      .then((data) => {
        if (!live) return
        setPriced({ sig, data })
        const s = splitNotices(data.notices)
        if (s.changes.length) {
          tell(s.changes)
          dispatch({ type: 'sync', drop: s.drop, dropFree: s.dropFree, reprice: s.reprice })
        }
      })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
    // sig covers outlet and lines
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, again, dispatch, tell])

  const current = priced && priced.sig === sig ? priced.data : null
  const items = useMemo(() => new Map((ctx?.items ?? []).map((m) => [m.id, m])), [ctx])
  const totals = current
    ? { subtotal: current.total - current.fee + current.promoDiscount, promo: current.promo && { name: current.promo.name, discount: current.promoDiscount }, fee: current.fee, total: current.total, pointsEarned: current.pointsEarned, pointsUsed: current.pointsUsed }
    : { ...localTotals(bag.lines, ctx?.fee ?? 0, ctx?.earnRate || 1), promo: null, pointsUsed: 0 }
  const unit = (key: string, seen: number) => current?.lines.find((l) => l.key === key)?.unitPrice ?? seen
  const problem = (l: BagLine) => { const m = items.get(l.productId); return m ? lineProblem(m, l) : null }
  const text = (n: Notice) => noticeText(n, items.get(n.productId)?.name)
  const notes = [...new Set([...changes.map(text), ...(current?.notices.filter((n) => n.kind === 'sold_out').map(text) ?? [])])]

  return {
    bag, dispatch, hydrated, ctx, items, totals, unit, problem, notes,
    /** Something in the bag has to be changed or taken out before it can be ordered. */
    stuck: bag.lines.some((l) => !!problem(l)), failed: failed ? errorMessage('') : '',
    /** Server notices from a refused order: shown with the others, and the bag is priced again. */
    refuse: useCallback((ns: Notice[]) => {
      const s = splitNotices(ns)
      tell(s.changes)
      dispatch({ type: 'sync', drop: s.drop, dropFree: s.dropFree, reprice: s.reprice })
      setAgain((n) => n + 1)
    }, [dispatch, tell]),
    clearChanges: useCallback(() => { unread = []; setChanges([]) }, []),
  }
}
