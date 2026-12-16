import { expect, test } from 'vitest'
import { fileCategories, fileOutletProducts, fileOutlets, fileProducts } from '@/lib/file-data'
import { buildHome, itemHref, placesLine } from '@/lib/home-data'

const home = () => buildHome({ outlets: fileOutlets(), categories: fileCategories(), products: fileProducts(), prices: fileOutletProducts('gmp') })

test('the index lists orderable items per visible category, photographed first', () => {
  const { index } = home()
  expect(index.items).toBe(40)
  expect(index.categories).toBe(7)
  expect(index.groups.map((g) => g.name)).toEqual(['Coffee', 'Signature Drinks', 'Matcha Series', 'Tea', 'Sparkling', 'Non Coffee', 'Snack'])
  const coffee = index.groups[0].items
  expect(coffee.map((i) => i.id)).toEqual([2001, 2002, 2003, 2004, 2005, 2006, 2101, 2007, 2008, 2009, 2010])
  expect(coffee[2]).toMatchObject({ name: 'Latte', price: 'Rp42.000' })
})

test('Sweet Moments: orderable photographed items link out, the rest are shown only', () => {
  const { tabs, signature } = home()
  const coffee = tabs.find((t) => t.key === 'coffee')!.rows
  expect(coffee.map((r) => r.id)).toEqual([2003, 2001, 2002, 2005, 2006, 2009, 2011, 2014, 2012])
  expect(coffee[0]).toMatchObject({ ord: true, pr: 'Rp42.000' })
  const hazelnut = coffee.find((r) => r.id === 2009)!
  expect(hazelnut).toMatchObject({ ord: false, pr: '' })
  expect(hazelnut.img).toMatch(/^data:image\/svg\+xml,/)
  const desserts = tabs.find((t) => t.key === 'desserts')!.rows
  expect(desserts.every((r) => !r.ord && r.pr === '')).toBe(true)
  expect(desserts[0].img).toBe('/assets/img/a1d3db7babe0.webp')
  expect(signature.map((r) => [r.name, r.ord])).toEqual([['Donut Latte', true], ['Fish & Chip', true], ['Croissant', false]])
})

test('outlets come from the data, and the count is spelled out', () => {
  expect(home().outlets.map((o) => o.id)).toEqual(['gmp', 'tri', 'sem', 'moi', 'tng', 'feb'])
  expect(placesLine(6)).toBe('Six places, one pass')
  expect(placesLine(12)).toBe('12 places, one pass')
})

test('drinks open their panel on the menu, other items their own page', () => {
  expect(itemHref('gmp', { id: 2011, kind: 'drink' })).toBe('/menu/gmp?drink=2011')
  expect(itemHref('tri', { id: 2055, kind: 'food' })).toBe('/menu/tri/2055')
})
