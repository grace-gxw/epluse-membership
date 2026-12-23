import { Outfit } from 'next/font/google'

/** The one typeface of E+E, next to its round logo. Next.js keeps a copy with the site; visitors never contact Google. */
export const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' })
