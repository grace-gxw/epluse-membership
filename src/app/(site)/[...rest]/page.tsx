import { notFound } from 'next/navigation'

/** An address that does not exist: without this, Next.js shows its own bare 404 page, because the app has two root layouts. */
export default function Missing() { notFound() }
