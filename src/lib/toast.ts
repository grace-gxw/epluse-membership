let timer: ReturnType<typeof setTimeout> | undefined

/** Shows a short message in the `#ts` strip of the site layout. */
export function toast(message: string, ms = 1800): void {
  const el = document.getElementById('ts')
  if (!el) return
  el.textContent = message
  el.classList.add('on')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('on'), ms)
}
