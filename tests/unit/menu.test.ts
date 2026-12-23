import { describe, expect, test } from 'vitest'
import { drinkGroups, type OptionGroup } from '@/lib/options'
import {
  buildLine, buildMenu, choicesOf, committedPoints, defaultSelection, lineProblem, memberOff, mergePairs, OAT_MILK, priceOf, redeemState, searchMenu, selectionOf,
  type MenuItem,
} from '@/lib/menu'
import type { CategoryRow, ProductRow } from '@/lib/file-data'
import type { CatalogueItem } from '@/lib/pricing'

const latteGroups = drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 9000)
const item = (o: Partial<MenuItem> = {}): MenuItem => ({ id: 2003, name: 'Latte', category: 'Coffee', desc: null, img: null, kind: 'drink', price: 42000,
  memberDiscount: 5000, available: true, groups: latteGroups, pts: null, isNew: false, ...o })
const oat = { Milk: 'Oat Milk' }

describe('the line a customer adds', () => {
  test('Latte with Oat Milk is Rp51.000 for a guest and Rp46.000 for a member', () => {
    const m = item()
    const guest = buildLine(m, { ...defaultSelection(m.groups), ...oat }, 1, '', { isMember: false })
    const member = buildLine(m, { ...defaultSelection(m.groups), ...oat }, 1, '', { isMember: true })
    expect(guest.error).toBeNull()
    expect(guest.line.seenUnitPrice).toBe(51000)
    expect(member.line.seenUnitPrice).toBe(46000)
    expect(guest.line.options).toEqual([
      { group: 'Temperature', choice: 'Iced', price: 0 }, { group: 'Ice', choice: 'Regular Ice', price: 0 },
      { group: 'Sweetness', choice: 'Regular Sugar', price: 0 }, { group: 'Milk', choice: 'Oat Milk', price: 9000 },
    ])
  })
  test('a hot drink carries no ice', () => {
    const m = item()
    const r = buildLine(m, { ...defaultSelection(m.groups), Temperature: 'Hot' }, 1, '', { isMember: false })
    expect(r.error).toBeNull()
    expect(r.line.options.map((o) => o.group)).toEqual(['Temperature', 'Sweetness', 'Milk'])
  })
  test('quantity stays 1 to 20 and the note stops at 140 characters', () => {
    const m = item()
    expect(buildLine(m, defaultSelection(m.groups), 99, '', { isMember: false }).line.qty).toBe(20)
    expect(buildLine(m, defaultSelection(m.groups), 0, '', { isMember: false }).line.qty).toBe(1)
    expect(buildLine(m, defaultSelection(m.groups), 1, '  ' + 'x'.repeat(200), { isMember: false }).line.note).toHaveLength(140)
  })
  test('a free line costs only its paid options', () => {
    const m = item()
    expect(buildLine(m, { ...defaultSelection(m.groups), ...oat }, 1, '', { isMember: true, free: true }).line.seenUnitPrice).toBe(9000)
  })
  test('a required group without a pick cannot be added', () => {
    const g: OptionGroup[] = [{ name: 'Size', required: true, choices: [{ name: 'Small', price: 0 }, { name: 'Large', price: 5000 }] }]
    const m = item({ groups: g, kind: 'food' })
    expect(defaultSelection(g)).toEqual({})
    expect(buildLine(m, {}, 1, '', { isMember: false }).error).toBe('Pick a Size')
    expect(buildLine(m, { Size: 'Large' }, 1, '', { isMember: false }).error).toBeNull()
  })
  test('Espresso has no groups, so one tap adds it', () => {
    const m = item({ name: 'Espresso', price: 20000, groups: [] })
    const r = buildLine(m, defaultSelection(m.groups), 1, '', { isMember: false })
    expect(r.error).toBeNull()
    expect(r.line.options).toEqual([])
    expect(r.line.seenUnitPrice).toBe(20000)
  })
  test('choicesOf ignores a pick that is not in the group', () => {
    expect(choicesOf(latteGroups, { Milk: 'Soy' })).toEqual([])
  })
})

describe('prices', () => {
  test('member discount never goes below zero', () => {
    expect(memberOff({ price: 4000, memberDiscount: 5000 })).toBe(4000)
    expect(priceOf(item({ price: 4000 }), [], false, true)).toBe(0)
  })
})

describe('points button', () => {
  test('not redeemable without a points price', () => expect(redeemState(null, { balance: 999 }, 0)).toEqual({ kind: 'none' }))
  test('a guest is asked to join', () => expect(redeemState(45, null, 0)).toEqual({ kind: 'guest', pts: 45 }))
  test('a member with enough points can redeem', () => {
    expect(redeemState(45, { balance: 45 }, 0)).toEqual({ kind: 'ok', pts: 45 })
    expect(redeemState(45, { balance: 44 }, 0)).toEqual({ kind: 'short', pts: 45, need: 1 })
  })
  test('free lines already in the bag use up the balance', () => {
    const committed = committedPoints([{ productId: 1, qty: 2, free: true }, { productId: 1, qty: 1, free: false }, { productId: 2, qty: 1, free: true }], { 1: 30, 2: 10 })
    expect(committed).toBe(70)
    expect(redeemState(45, { balance: 100 }, committed)).toEqual({ kind: 'short', pts: 45, need: 15 })
  })
})

describe('pairs', () => {
  const on = new Set([1, 2, 3, 4, 5])
  test('manual pair first, then the rest, at most three', () => expect(mergePairs(9, 4, [2, 4, 1, 3], on)).toEqual([4, 2, 1]))
  test('only what is on sale here, never the product itself', () => expect(mergePairs(2, null, [2, 77, 3], on)).toEqual([3]))
  test('nothing at all', () => expect(mergePairs(2, null, [], on)).toEqual([]))
})

describe('the menu', () => {
  const cats: CategoryRow[] = [{ id: 1, name: 'Coffee', sort: 1, hidden: false }, { id: 2, name: 'Signature Drinks', sort: 2, hidden: false }, { id: 3, name: 'Desserts', sort: 3, hidden: true }]
  const p = (id: number, name: string, category_id: number, kind: ProductRow['kind'], drink = kind === 'drink'): ProductRow => ({ id, name, category_id, kind, description: null,
    image_path: null, drink_profile: drink ? { temps: 'both', sugar: true, ice: true, milk: true } : null, option_groups: [], pair_product_id: null, archived: false })
  const products = [p(2001, 'Espresso', 1, 'drink', false), p(2003, 'Latte', 1, 'drink'), p(2011, 'Donut Latte', 2, 'drink'), p(2101, 'Caramel Macchiato', 1, 'drink'), p(54, 'Tiramisu', 3, 'display'), p(OAT_MILK, 'Oat Milk (Additional)', 1, 'drink', false)]
  const ci = (id: number, name: string, extra: Partial<CatalogueItem> = {}): [number, CatalogueItem] => [id, { id, name, price: 40000, available: true, archived: false, orderable: true, ingredientCost: null, memberDiscount: 0, ...extra }]
  const items = new Map([ci(2001, 'Espresso'), ci(2003, 'Latte', { ingredientCost: 13500 }), ci(2011, 'Donut Latte'), ci(2101, 'Caramel Macchiato'), ci(OAT_MILK, 'Oat Milk (Additional)')])
  const menu = buildMenu({ outlet: { id: 'gmp', name: 'E+E GMP', short_name: 'Gajah Mada Plaza' }, categories: cats, products, items, groups: new Map(), pointsDivisor: 300 })
  const all = menu.categories.flatMap((c) => c.items)

  test('lists by category order and leaves out display items, hidden categories and the milk choice', () => {
    expect(menu.categories.map((c) => c.name)).toEqual(['Coffee', 'Signature Drinks'])
    expect(all.map((i) => i.id)).toEqual([2001, 2003, 2101, 2011])
    expect(menu.outlet).toEqual({ id: 'gmp', name: 'E+E GMP', sub: 'Gajah Mada Plaza' })
  })
  test('points price and the New tag follow the rules', () => {
    const by = (id: number) => all.find((i) => i.id === id)!
    expect(by(2003).pts).toBe(45)
    expect(by(2001).pts).toBeNull()
    expect([2101, 2011, 2003].map((id) => by(id).isNew)).toEqual([true, false, false])
  })
  test('search keeps matching names and drops empty categories', () => {
    expect(searchMenu(menu.categories, 'LATTE').map((c) => [c.name, c.items.map((i) => i.id)])).toEqual([['Coffee', [2003]], ['Signature Drinks', [2011]]])
    expect(searchMenu(menu.categories, 'zzz')).toEqual([])
    expect(searchMenu(menu.categories, '  ')).toBe(menu.categories)
  })
})

describe('a line that cannot be ordered as it is', () => {
  const m = item(), { line } = buildLine(m, { ...defaultSelection(m.groups), ...oat }, 1, '', { isMember: false })
  test('sold out, a choice that is gone, a choice with another price', () => {
    expect(lineProblem(m, line)).toBeNull()
    expect(lineProblem({ ...m, available: false }, line)).toBe('Sold out today')
    expect(lineProblem(item({ groups: latteGroups.map((g) => ({ ...g, choices: g.choices.filter((c) => c.name !== 'Oat Milk') })) }), line)).toBe('Oat Milk is not available today')
    expect(lineProblem(item({ groups: drinkGroups({ temps: 'both', sugar: true, ice: true, milk: true }, 10000) }), line)).toBe('Oat Milk has a new price, choose it again')
  })
})

describe('editing a line', () => {
  test('selectionOf reads a saved line back into the panel choices', () => {
    const m = item()
    const sel = { ...defaultSelection(m.groups), Temperature: 'Hot', ...oat }
    const { line } = buildLine(m, sel, 2, 'x', { isMember: false })
    const back = selectionOf(m.groups, line.options)
    expect(back.Temperature).toBe('Hot')
    expect(back.Milk).toBe('Oat Milk')
    expect(choicesOf(m.groups, back)).toEqual(line.options)
  })
  test('a group the line does not have starts on its default', () => {
    const m = item()
    expect(selectionOf(m.groups, [])).toEqual(defaultSelection(m.groups))
  })
})
