'use client'
import { useActionState } from 'react'
import { joinAction, type JoinState } from './actions'

export function JoinForm({ next }: { next: string }) {
  const [s, action, pending] = useActionState<JoinState, FormData>(joinAction, { step: 'phone' })
  return (
    <main>
      <h1>Join E+E Members Club</h1>
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="step" value={s.step} />
        {s.step === 'phone' ? (
          <label>Phone number <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></label>
        ) : (
          <>
            <input type="hidden" name="phone" value={s.phone} />
            <label>6-digit code sent to {s.phone} <input name="code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" required /></label>
          </>
        )}
        {s.error && <p role="alert">{s.error}</p>}
        <button disabled={pending}>{s.step === 'phone' ? 'Send code' : 'Verify'}</button>
      </form>
    </main>
  )
}
