import { expect, test } from 'vitest'
import { api } from './api'
import { anon, newMember, sql } from './helpers'

// The stand-in must refuse what Supabase refuses, or the tests built on it prove nothing.
test('reads with a filter, an order and a linked row', async () => {
  const { data, error } = await api(anon).from('outlet_products').select('price, product:products(id, name)').eq('outlet_id', 'gmp').in('product_id', [2003, 2002]).order('product_id')
  expect(error).toBeNull()
  expect(data).toEqual([{ price: 32000, product: { id: 2002, name: 'Americano' } }, { price: 42000, product: { id: 2003, name: 'Latte' } }])
})
test('single and maybeSingle', async () => {
  expect((await api(anon).from('outlets').select('id').eq('id', 'nope').maybeSingle())).toMatchObject({ data: null, error: null })
  expect((await api(anon).from('outlets').select('id').eq('id', 'nope').single()).error?.code).toBe('PGRST116')
  expect((await api(anon).from('outlets').select('id, sort').eq('id', 'gmp').single()).data).toEqual({ id: 'gmp', sort: 1 })
})
test('a column or table that is not open is refused', async () => {
  expect((await api(anon).from('promos').select('created_by')).error?.code).toBe('42501')
  expect((await api(anon).from('orders').select('id')).error?.code).toBe('42501')
  expect((await api(anon).from('outlets').update({ name: 'x' }).eq('id', 'gmp')).error?.code).toBe('42501')
})
test('functions: rows, one row, a number, a bare error code, an unknown argument', async () => {
  const m = await newMember({ points: 40 })
  expect((await api(m.who).rpc('member_balance', { p_member: m.id })).data).toMatchObject([{ balance: 40 }])
  expect((await api(anon).rpc('outlet_queue', { p_outlet: 'gmp' })).data).toBeTypeOf('number')
  expect((await api().rpc('adjust_points', { p_actor: m.id, p_member: m.id, p_points: 5, p_note: 'x' })).error?.message).toBe('forbidden')
  expect((await api(anon).rpc('adjust_points', { p_actor: m.id, p_member: m.id, p_points: 5, p_note: 'x' })).error?.code).toBe('42501')
  expect((await api().rpc('outlet_queue', { outlet: 'gmp' } as never)).error?.code).toBe('PGRST202')
})
test('insert, update and delete with the changed rows back', async () => {
  const c = await api().from('categories').insert({ name: 'Api test', sort: 99 }).select('id, name').single()
  expect(c.data).toMatchObject({ name: 'Api test' })
  expect((await api().from('categories').update({ sort: 98 }).eq('id', c.data!.id).select('sort').single()).data).toEqual({ sort: 98 })
  await api().from('categories').delete().eq('id', c.data!.id)
  expect(await sql('select 1 from categories where id = $1', [c.data!.id])).toEqual([])
})
