'use client'
import { useEffect, type RefObject } from 'react'
import { useReducedMotion } from '@/lib/motion'

/** Numbers marked `.m-ct data-to="N"` count up from 0 when they scroll into view. Under reduced motion they just show N. */
export function useCountUp(root: RefObject<HTMLElement | null>): void {
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = root.current
    if (!el || reduced || !('IntersectionObserver' in window)) return
    const raf = new Set<number>()
    const count = (n: HTMLElement) => {
      const to = Number(n.dataset.to)
      if (Number.isNaN(to)) return
      const t0 = performance.now(), dur = Math.min(1600, 500 + to * 6)
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / dur)
        n.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf.add(requestAnimationFrame(step))
      }
      raf.add(requestAnimationFrame(step))
    }
    const nums = [...el.querySelectorAll<HTMLElement>('.m-ct')]
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { count(e.target as HTMLElement); io.unobserve(e.target) }
    }), { threshold: 0.18, rootMargin: '0px 0px -8% 0px' })
    nums.forEach((n) => { n.textContent = '0'; io.observe(n) })
    return () => {
      io.disconnect(); raf.forEach(cancelAnimationFrame)
      nums.forEach((n) => { n.textContent = n.dataset.to ?? n.textContent })
    }
  }, [root, reduced])
}
