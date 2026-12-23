'use server'
import { z } from 'zod'
import { loadOutletCatalogue } from '@/lib/catalogue'
import { flatItems, type MenuItem } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'
import { rewardItems, type Reward } from '@/lib/rewards'
import { OutletId } from '@/lib/schemas'
import type { Hours } from '@/lib/slots'
import { loadPairs, loadQueue } from '@/lib/site-data'

export type BagContext = {
  outlet: { id: string; name: string; sub: string }
  hours: Hours
  /** The products in the bag and the ones suggested for them. */
  items: MenuItem[]
  /** Product id to the products that go with it. */
  pairs: Record<number, number[]>
  /** Null for a guest. */
  member: { balance: number } | null
  pts: Record<number, number>
  /** What points buy here. Empty for a guest. */
  rewards: Reward[]
  /** Drinks waiting at the outlet, or null when it is not known. */
  queue: number | null
  earnRate: number
  fee: number
}

const Input = z.object({ outlet: OutletId, productIds: z.array(z.number().int().positive()).max(50) })

/** Read-only: what the bag and checkout pages show around the lines (names, photos, choices, hours, suggestions). */
export async function bagContext(i: { outlet: string; productIds: number[] }): Promise<BagContext | null> {
  const { outlet, productIds } = Input.parse(i)
  const page = await loadMenuPage(outlet)
  if (!page) return null
  const [cat, queue] = await Promise.all([loadOutletCatalogue(outlet, true), loadQueue(outlet)])
  const all = new Map(flatItems(page.menu).map((m) => [m.id, m]))
  const pairs: Record<number, number[]> = {}
  await Promise.all(productIds.map(async (id) => { pairs[id] = (await loadPairs(outlet, id)).filter((p) => all.has(p)) }))
  const want = new Set([...productIds, ...Object.values(pairs).flat()])
  return {
    outlet: page.menu.outlet,
    hours: { openTime: cat.outlet.openTime, closeTime: cat.outlet.closeTime, slotMinutes: cat.outlet.slotMinutes, leadMinutes: cat.outlet.leadMinutes },
    items: [...want].flatMap((id) => all.get(id) ?? []),
    pairs, queue, rewards: page.member ? rewardItems(page.menu) : [], member: page.member, pts: page.pts, earnRate: cat.settings.earnRate, fee: cat.settings.serviceFee,
  }
}
