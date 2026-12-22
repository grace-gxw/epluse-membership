import 'server-only'
import { randomUUID } from 'node:crypto'
import type { Result } from './errors'
import { supabaseAdmin } from './supabase/admin'

const MAX = 2 * 1024 * 1024 // also the limit of the storage bucket

/** The real kind of picture, from its first bytes. The name and type that the browser sends can say anything. */
function kindOf(b: Uint8Array): { ext: string; type: string } | null {
  const has = (at: number, ...bytes: number[]) => bytes.every((x, i) => b[at + i] === x)
  if (has(0, 0x89, 0x50, 0x4e, 0x47)) return { ext: 'png', type: 'image/png' }
  if (has(0, 0xff, 0xd8, 0xff)) return { ext: 'jpg', type: 'image/jpeg' }
  if (has(0, 0x52, 0x49, 0x46, 0x46) && has(8, 0x57, 0x45, 0x42, 0x50)) return { ext: 'webp', type: 'image/webp' }
  return null
}

/** Stores an uploaded picture and gives its public address. Every upload gets a new name, so no browser shows an old one. */
export async function storePicture(file: unknown, name: string): Promise<Result<{ url: string }>> {
  if (!(file instanceof File) || !file.size || file.size > MAX) return { ok: false, error: 'bad_file' }
  const bytes = new Uint8Array(await file.arrayBuffer()), kind = kindOf(bytes)
  if (!kind) return { ok: false, error: 'bad_file' }
  const path = `${name}${randomUUID()}.${kind.ext}`, bucket = supabaseAdmin.storage.from('products')
  const { error } = await bucket.upload(path, bytes, { contentType: kind.type, cacheControl: '31536000' })
  if (error) { console.error('upload failed', path, error.message); return { ok: false, error: 'unknown' } }
  return { ok: true, url: bucket.getPublicUrl(path).data.publicUrl }
}
