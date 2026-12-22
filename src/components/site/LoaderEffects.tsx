'use client'
import { useEffect } from 'react'
import { heroIn, useReveal } from '@/lib/motion'

const R = [112, 84, 56], W = [1.3, 1.95, 2.6], A0 = [-2.2, 0.4, 2.6]
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const cl = (x: number) => Math.max(0, Math.min(1, x))
let intro: boolean | null = null

/** Opening sequence: once per visit, skippable, never under reduced motion, over by 2.9 s. Also runs the reveal observer. */
export function LoaderEffects() {
  useReveal()
  useEffect(() => {
    const l = document.getElementById('ld')
    if (!l) return
    // The inline script normally hides it. It does not run when the page is drawn in the browser, as a "not found" page is.
    intro ??= !sessionStorage.getItem('ee_intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!intro) l.className = 'ld-q x'
    if (l.classList.contains('ld-q')) { heroIn(); return }
    sessionStorage.setItem('ee_intro', '1')
    const dots = [...l.querySelectorAll<HTMLElement>('.oi-d')]
    const t0 = performance.now()
    let raf = 0
    const lift = () => { l.classList.add('x'); heroIn() }
    const fr = (now: number) => {
      const t = (now - t0) / 1000, e = ease(cl((t - 0.55) / 1.25))
      dots.forEach((d, i) => {
        const a = A0[i] + W[i] * Math.min(t, 1.8) * (1 - e * 0.35)
        const ox = Math.cos(a) * R[i], oy = Math.sin(a) * R[i], tx = (i - 1) * 34, ty = 78
        d.style.transform = `translate(${ox + (tx - ox) * e}px,${oy + (ty - oy) * e}px)`
      })
      l.style.setProperty('--e', e.toFixed(3))
      if (t > 1.55) l.classList.add('oi-lw-in')
      if (t > 2.05) l.classList.add('oi-wm-in')
      if (t < 2.9) raf = requestAnimationFrame(fr); else lift()
    }
    raf = requestAnimationFrame(fr)
    const skip = () => { cancelAnimationFrame(raf); lift() }
    l.querySelector('.oi-sk')?.addEventListener('click', skip)
    return () => cancelAnimationFrame(raf)
  }, [])
  return null
}
