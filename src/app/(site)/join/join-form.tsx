'use client'
import { useActionState } from 'react'
import { joinAction, type JoinState } from './actions'

export function JoinForm({ next }: { next: string }) {
  const [s, action, pending] = useActionState<JoinState, FormData>(joinAction, { step: 'phone' })
  return (
    <div className="wrap pgx acc ac-narrow">
      <h1 className="sf">{s.step === 'phone' ? 'Sign in or join' : 'Enter the code'}</h1>
      <p>{s.step === 'phone' ? 'We send a code to your phone. New here? Your pass is made right after.' : `We sent a 6-digit code to ${s.phone}.`}</p>
      <form className="ac-form" action={action} key={s.step}>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="step" value={s.step} />
        {s.step === 'phone' ? (
          <label>Phone number<input className="inp" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" required autoFocus /></label>
        ) : (
          <>
            <input type="hidden" name="phone" value={s.phone} />
            <label>Code<input className="inp" name="code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" autoComplete="one-time-code" required autoFocus /></label>
          </>
        )}
        {s.error && <p className="ac-msg bad" role="alert">{s.error}</p>}
        <button className="btn" disabled={pending}>{s.step === 'phone' ? 'Send code' : 'Continue'}</button>
      </form>
      {s.step === 'code' && <a className="ac-back" href={`/join?next=${encodeURIComponent(next)}`}>Use another number, or send a new code</a>}
    </div>
  )
}
