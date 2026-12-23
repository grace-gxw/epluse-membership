'use client'
import { useActionState, useState } from 'react'
import { joinAction, type JoinState } from './actions'

/** Phone number first, then the code that was sent to it. A new number becomes a member on the next page. */
export function JoinForm({ next }: { next: string }) {
  const [s, action, pending] = useActionState<JoinState, FormData>(joinAction, { step: 'phone' })
  const [typed, setTyped] = useState('') // stays in the field when the number is refused
  const phone = s.step === 'phone'
  return (
    <>
      <p className="ttl big">{phone ? 'Good days start here' : 'Enter the code'}</p>
      <p className="mut">{phone ? 'Your phone number is your membership.' : `We sent a 6-digit code to ${s.phone}.`}</p>
      <form className="form" action={action} key={s.step}>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="step" value={s.step} />
        {phone ? <label>Phone number<input className="inp" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" value={typed} onChange={(e) => setTyped(e.target.value)} required aria-invalid={!!s.error || undefined} aria-describedby="join-e" /></label> : <>
          <input type="hidden" name="phone" value={s.phone} />
          <label>Code<input className="inp" name="code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" autoComplete="one-time-code" required autoFocus aria-invalid={!!s.error || undefined} aria-describedby="join-e" /></label>
        </>}
        {s.error && <p className="bad" role="alert" id="join-e">{s.error}</p>}
        <button className="btn" disabled={pending}>{phone ? 'Send me a code' : 'Continue'}</button>
      </form>
      {!phone && <a className="txt" href={`/join?next=${encodeURIComponent(next)}`}>Use another number, or send a new code</a>}
    </>
  )
}
