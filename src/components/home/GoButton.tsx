'use client'
import { useRouter } from 'next/navigation'

/** A button that opens a page, for the prototype's `<button class="btn" onclick="go(...)">`. */
export function GoButton({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const router = useRouter()
  return <button className={className} onClick={() => router.push(href)}>{children}</button>
}
