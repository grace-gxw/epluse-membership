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
  const h = document.querySelector('.r-hero') ?? document.querySelector('.e-hero')
  if (!h) return
  if (instant) h.classList.add('now')
  h.classList.add('go')
}

const REVEAL = '.m-up,.m-ln,.m-stg,.m-clip,.m-wipe,.m-slide,.m-card,.rr,.s74,.rv,.rv2'

/** Adds `in` to entrance elements as they scroll into view (at once under reduced motion). Elements added later (Suspense, client fetch) are picked up by a MutationObserver on #app. */
export function useReveal(): void {
  const path = usePathname()
  const reduced = useReducedMotion()
  useEffect(() => {
    const instant = reduced || !('IntersectionObserver' in window)
    const io = instant ? null : new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io!.unobserve(e.target) }
    }), { threshold: 0.18, rootMargin: '0px 0px -8% 0px' })
    const seen = new WeakSet<Element>()
    const take = (els: Iterable<Element>) => {
      for (const e of els) {
        if (seen.has(e)) continue
        seen.add(e)
        // The hero is staged by heroIn(), not by scrolling.
        if (instant) e.classList.add('in'); else if (!e.closest('.e-hero')) io!.observe(e)
      }
    }
    const scan = (root: ParentNode) => {
      take(root.querySelectorAll(REVEAL))
      if (root instanceof Element && root.matches(REVEAL)) take([root])
    }
    scan(document)
    const app = document.getElementById('app')
    const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n instanceof Element) scan(n) })))
    if (app) mo.observe(app, { childList: true, subtree: true })
    if (instant) heroIn(true)
    else {
      const ld = document.getElementById('ld')
      if (!ld || ld.classList.contains('x')) requestAnimationFrame(() => heroIn())
    }
    return () => { mo.disconnect(); io?.disconnect() }
  }, [path, reduced])
}
