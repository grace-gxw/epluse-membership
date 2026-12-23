'use server'
import { z } from 'zod'
import { OutletId } from '@/lib/schemas'
import { loadPairs } from '@/lib/site-data'

/** Read-only: what goes well with an item at this outlet. */
export async function pairsFor(outlet: string, productId: number): Promise<number[]> {
  return loadPairs(OutletId.parse(outlet), z.number().int().positive().parse(productId))
}
