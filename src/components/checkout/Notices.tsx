import { headsUp } from '@/lib/checkout'

/** What changed in the bag since it was filled: a new price, something sold out. */
export function Notices({ notes }: { notes: string[] }) {
  return notes.length ? <p className="note" role="status">{headsUp(notes)}</p> : null
}
