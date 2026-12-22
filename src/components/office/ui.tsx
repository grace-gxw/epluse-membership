'use client'
/* eslint-disable @next/next/no-img-element */
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useId, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from 'react'
import type { Result } from '@/lib/errors'
import { officeError } from '@/lib/office-text'

/** Runs a server action, then shows its error or calls `then`, and loads the page's data again. `busy` lasts until the new data is there. `say`: other words for an error. */
export function useAct(say: Record<string, string> = {}) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const running = useRef(false) // a second press before the button is drawn as disabled must not count: a free drink would be taken twice
  const act = <T extends object>(run: () => Promise<Result<T>>, then?: (r: T) => void | Promise<void>) => {
    if (running.current) return
    running.current = true
    start(async () => {
      setError('')
      let r: Result<T>
      try { r = await run() } catch (e) { unstable_rethrow(e); r = { ok: false, error: '' } } finally { running.current = false }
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
