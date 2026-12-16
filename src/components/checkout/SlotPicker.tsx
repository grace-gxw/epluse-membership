import { errorMessage } from '@/lib/errors'
import { slotLabel } from '@/lib/checkout'

/** "As soon as it is ready" and the next pickup times, as the prototype's radio tiles. `value` is 'asap' or a slot's ISO time. */
export function SlotPicker({ asap, slots, value, onChange }: { asap: boolean; slots: string[]; value: string; onChange: (v: string) => void }) {
  if (!asap) return <div className="err" role="alert">{errorMessage('closed')}</div>
  const all: [string, string][] = [['asap', 'As soon as it is ready'], ...slots.map((s): [string, string] => [s, slotLabel(s)])]
  return (
    <div className="o-slots">
      {all.map(([v, l]) => (
        <label key={v} className={value === v ? 'on' : ''}>
          <input type="radio" name="sl" checked={value === v} onChange={() => onChange(v)} />{l}
        </label>
      ))}
    </div>
  )
}
