import { expect, test } from 'vitest'
import cat from '../../supabase/seed/catalogue.json'
import { buildSeedSql } from '../../scripts/build-seed.mjs'
const by = (n: string) => cat.products.find(p => p.name === n)!
test('catalogue matches the running prototype', () => {
  expect(cat.outlets.map(o => o.id)).toEqual(['gmp','tri','sem','moi','tng','feb'])
  expect(cat.categories.filter(c => !c.hidden).map(c => c.name))
    .toEqual(['Coffee','Signature Drinks','Matcha Series','Tea','Sparkling','Non Coffee','Snack'])
  expect(cat.products.filter(p => p.kind !== 'display')).toHaveLength(40)
  expect(by('Espresso')).toMatchObject({ price: 20000, drink: null })
  expect(by('Latte')).toMatchObject({ price: 42000, kind: 'drink' })
  expect(by('Oat Milk (Additional)').price).toBe(9000)
  expect(by('Fish & Chip')).toMatchObject({ price: 65000, kind: 'food' })
  expect(cat.products.filter(p => p.kind === 'display').map(p => p.id).sort((a,b)=>a-b)).toEqual([54,55,56,57,58,59,60])
  expect(cat.products.every(p => p.image === null || p.image.startsWith('/assets/'))).toBe(true)
})
test('seed prices every orderable product at every outlet', () => {
  const sql = buildSeedSql(cat)
  expect(sql.match(/\('(gmp|tri|sem|moi|tng|feb)', \d+, \d+, true, null\)/g)).toHaveLength(6 * 40)
})
