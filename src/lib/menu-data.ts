import 'server-only'
import { getMember } from './auth'
import { loadOutletCatalogue } from './catalogue'
import { buildMenu, type MenuData } from './menu'
import { loadBalance, loadCategories, loadOutlets, loadProducts } from './site-data'

export type MenuPage = {
  menu: MenuData
  /** Null for a guest. */
  member: { balance: number } | null
  /** Points price of every item that can be redeemed, to work out what free lines in the bag already cost. */
  pts: Record<number, number>
}

/** Everything the menu and product pages need for one outlet, or null when there is no such outlet. */
export async function loadMenuPage(outletId: string): Promise<MenuPage | null> {
  const outlet = (await loadOutlets()).find((o) => o.id === outletId)
  if (!outlet) return null
  // The catalogue is read as a member so that member prices are known; the client decides which price applies.
  const [cat, categories, products, gate] = await Promise.all([loadOutletCatalogue(outletId, true), loadCategories(), loadProducts(), getMember()])
  const menu = buildMenu({ outlet, categories, products, items: cat.items, groups: cat.groups, pointsDivisor: cat.settings.pointsDivisor })
  const member = gate.kind === 'member' ? { balance: (await loadBalance(gate.member.userId)).balance } : null
  const pts: Record<number, number> = {}
  for (const c of menu.categories) for (const i of c.items) if (i.pts !== null) pts[i.id] = i.pts
  return { menu, member, pts }
}
