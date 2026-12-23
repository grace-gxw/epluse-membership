'use client'
/* eslint-disable @next/next/no-img-element */
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useId, useLayoutEffect, useRef, useState, useTransition, type ComponentProps, type ReactNode } from 'react'
import type { Result } from '@/lib/errors'
import { digits, grouped, officeError } from '@/lib/office-text'

/**
 * Runs a server action, then shows its error or calls `then`, and loads the page's data again. `busy` lasts until the new data is there. `say`: other words for an error.
 * `many`: for switches. Several may be pressed while one is still being saved; Next sends them one after the other.
 */
export function useAct(say: Record<string, string> = {}) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const running = useRef(false) // a second press before the button is drawn as disabled must not count: a free drink would be taken twice
  const act = <T extends object>(run: () => Promise<Result<T>>, then?: (r: T) => void | Promise<void>, many = false) => {
    if (!many) { if (running.current) return; running.current = true }
    setError('') // out here, or the old message stays until the new data is there
    start(async () => {
      let r: Result<T> | undefined
      try { r = await run() } catch (e) { unstable_rethrow(e) } finally { if (!many) running.current = false }
      if (!r) return setError(officeError('')) // nothing came back, so perhaps there is no connection: loading again now could lose the page
      if (r.ok) await then?.(r); else setError(say[r.error] ?? officeError(r.error))
      router.refresh()
    })
  }
  return { act, busy, error, setError }
}

/** A window over the page. Show it by rendering it; Esc and its own buttons close it. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null), id = useId()
  useLayoutEffect(() => {
    const d = box.current!
    d.showModal()
    return () => d.close() // gives the focus back to the button that opened it
  }, [])
  return <dialog ref={box} aria-labelledby={id} onClose={() => { if (!box.current?.open) onClose() }}><div className="dg"><h2 id={id}>{title}</h2>{children}</div></dialog>
}

export function Confirm({ title, yes, bad, busy, error, onYes, onClose, children }: { title: string; yes: string; bad?: boolean; busy: boolean; error?: string; onYes: () => void; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      <p className="err" role="alert">{error}</p>
      <div className="end"><button className="btn ln" type="button" onClick={onClose}>Kembali</button><button className={bad ? 'btn bad' : 'btn'} type="button" disabled={busy} onClick={onYes}>{yes}</button></div>
    </Dialog>
  )
}

export function Switch({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: (on: boolean) => void }) {
  return <button className="sw" type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} />
}

export const Thumb = ({ src }: { src: string | null }) => (src ? <img className="th" src={src} alt="" loading="lazy" /> : <span className="th" aria-hidden="true">Foto</span>)

/** A whole number as text, with dots as soon as the field is left. */
export function NumberInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<ComponentProps<'input'>, 'value' | 'onChange'>) {
  return <input inputMode="numeric" autoComplete="off" {...rest} value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => onChange(/\d/.test(value) ? grouped(digits(value)) : '')} />
}

const MAX = 2 * 1024 * 1024 // the limit of the server
/** The picture itself, or a smaller JPEG of it when it is too large to send, as most phone photos are. Null: this is not a picture we can use. */
async function fit(file: File): Promise<File | null> {
  if (!/^image\/(webp|png|jpeg)$/.test(file.type)) return null
  try {
    const b = await createImageBitmap(file)
    if (file.size <= MAX) return file
    const k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = document.createElement('canvas'), g = c.getContext('2d')!
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k)
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height)
    const small = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/jpeg', 0.85))
    return small && small.size <= MAX ? new File([small], 'gambar.jpg', { type: 'image/jpeg' }) : null
  } catch { return null }
}

export type Picked = { file: File; url: string }
/** A picture with a button to choose another one. `children`: the picture now. */
export function PictureInput({ label, onPick, children }: { label: string; onPick: (p: Picked | null) => void; children: ReactNode }) {
  const [bad, setBad] = useState(false)
  async function pick(input: HTMLInputElement) {
    const chosen = input.files?.[0], file = chosen ? await fit(chosen) : null
    setBad(!!chosen && !file)
    if (!file) input.value = '' // so the name of a refused file does not stay there
    onPick(file && { file, url: URL.createObjectURL(file) })
  }
  return <div className="ph2">{children}<label>{label} <small>WebP, PNG, atau JPEG. Yang lebih dari 2 MB dikecilkan otomatis.</small><input type="file" accept="image/webp,image/png,image/jpeg" onChange={(e) => pick(e.currentTarget)} /><span className="err" role="alert">{bad && 'Berkas ini tidak bisa dibaca sebagai gambar. Pilih gambar lain.'}</span></label></div>
}
/** Sends a picture. */
export async function upload(p: Picked, send: (f: FormData) => Promise<Result<{ url: string }>>): Promise<Result<{ url: string }>> {
  const f = new FormData()
  f.set('file', p.file)
  return send(f)
}

/** Picks an outlet by going to the same page with ?outlet=. */
export function OutletSelect({ outlets, value, all, query = '' }: { outlets: { id: string; name: string }[]; value: string; all?: boolean; query?: string }) {
  const router = useRouter()
  return (
    <select className="short" aria-label="Outlet" value={value} onChange={(e) => router.push(`?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), ...(e.target.value && { outlet: e.target.value }) })}`)}>
      {all && <option value="">Semua outlet</option>}
      {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  )
}
