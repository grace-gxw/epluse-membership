import { headsUp } from '@/lib/checkout'

/** "Heads up: ..." above the bag when something in it changed or ran out. */
export function Notices({ notes }: { notes: string[] }) {
  if (!notes.length) return null
  return <div className="o-warn" role="status">{headsUp(notes)}</div>
}
