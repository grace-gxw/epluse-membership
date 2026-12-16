'use client'
import { useEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) },
    () => matchMedia(query).matches,
    () => false,
  )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

/** Hero entrance: `now` skips the animation (prototype heroIn). */
export function heroIn(instant = false) {
  const h = document.querySelector('.e-hero')
  if (!h) return
  if (instant) h.classList.add('now')
  h.classList.add('go')
}

const REVEAL = '.m-up,.m-ln,.m-stg,.m-clip,.m-wipe,.m-slide,.m-card'

/** Adds `in` to entrance elements as they scroll into view (all at once under reduced motion). Re-runs per route. */
export function useReveal(): void {
  const path = usePathname()
  const reduced = useReducedMotion()
  useEffect(() => {
    const els = [...document.querySelectorAll(REVEAL)]
    const all = () => els.forEach((e) => e.classList.add('in'))
    if (reduced || !('IntersectionObserver' in window)) { all(); heroIn(true); return }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { threshold: 0.18, rootMargin: '0px 0px -8% 0px' })
    // The hero is staged by heroIn(), not by scrolling.
    els.forEach((e) => { if (!e.closest('.e-hero')) io.observe(e) })
    const ld = document.getElementById('ld')
    if (!ld || ld.classList.contains('x')) requestAnimationFrame(() => heroIn())
    return () => io.disconnect()
  }, [path, reduced])
}
