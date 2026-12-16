'use client'
import { useEffect, useRef } from 'react'
import { useMedia, useReducedMotion } from '@/lib/motion'

/** A quiet ring that names what a click will do. Fine pointers only, never under reduced motion. */
export function Cursor() {
  const fine = useMedia('(hover: hover) and (pointer: fine)')
  const reduced = useReducedMotion()
  const on = fine && !reduced
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ring.current, sp = label.current
    if (!on || !el || !sp) return
    let tx = -99, ty = -99, x = -99, y = -99, raf = 0
    const loop = () => {
      raf = 0
      x += (tx - x) * 0.2; y += (ty - y) * 0.2
      el.style.transform = `translate3d(${x}px,${y}px,0)`
      if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(loop)
    }
    const move = (e: MouseEvent) => {
      tx = e.clientX; ty = e.clientY
      const t = (e.target as Element).closest?.<HTMLElement>('[data-cur],a,button,[role=button],input,select')
      el.className = t ? (t.dataset.cur ? 'lb' : 'hv') : ''
      sp.textContent = t?.dataset.cur ?? ''
      if (!raf) raf = requestAnimationFrame(loop)
    }
    const leave = () => { el.className = 'off' }
    addEventListener('mousemove', move, { passive: true })
    document.addEventListener('mouseleave', leave)
    return () => { removeEventListener('mousemove', move); document.removeEventListener('mouseleave', leave); cancelAnimationFrame(raf) }
  }, [on])

  return on ? <div id="cur" ref={ring}><span ref={label} /></div> : null
}
