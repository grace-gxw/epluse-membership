'use client'

/** Runs while the page is being read, before it is shown (see preventing-flash-before-hydration.md in the Next.js docs). */
export function InlineScript({ html }: { html: string }) {
  return <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
}
