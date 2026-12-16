'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useBag } from '@/lib/bag'

export type OutletName = { id: string; name: string; short_name: string }

/** Shown when the bag holds another outlet's items and the customer adds from a different outlet. */
export function OutletSwitchModal({ outlets }: { outlets: OutletName[] }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const box = useRef<HTMLDivElement>(null)
  const open = !!bag.conflict

  // Focus moves in on open, stays inside on Tab, Escape dismisses, focus returns on close.
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const items = () => [...(box.current?.querySelectorAll<HTMLElement>('button') ?? [])]
    items()[0]?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { dispatch({ type: 'dismissConflict' }); return }
      if (e.key !== 'Tab') return
      const b = items(), first = b[0], last = b[b.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); prev?.focus?.() }
  }, [open, dispatch])

  if (!bag.conflict) return null
  const to = bag.conflict
  const from = outlets.find((o) => o.id === bag.outlet)
  return (
    <div className="mo">
      <div className="mb" ref={box} role="dialog" aria-modal="true" aria-labelledby="sw-h">
        <h2 id="sw-h">Switching spots?</h2>
        <p className="mut">Your bag is from {from?.short_name ?? bag.outlet ?? 'another outlet'}. Menus and prices differ there, so we will clear it.</p>
        <button className="btn" onClick={() => { dispatch({ type: 'clear' }); router.push(`/menu/${to}`) }}>Clear and switch</button>{' '}
        <button className="btn al" onClick={() => dispatch({ type: 'dismissConflict' })}>Keep my bag</button>
      </div>
    </div>
  )
}
