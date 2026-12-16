'use client'
import { useActionState } from 'react'
import { profileAction } from './actions'

export function ProfileForm({ next }: { next: string }) {
  const [s, action, pending] = useActionState(profileAction, {} as { error?: string })
  return (
    <main>
      <h1>Your details</h1>
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        <label>Name <input name="name" required minLength={2} autoComplete="name" /></label>
        <label>Email (optional) <input name="email" type="email" autoComplete="email" /></label>
        <label>Birthday (optional) <input name="birthday" type="date" /></label>
        <label><input name="consent" type="checkbox" required /> I agree to the <a href="/privacy">privacy policy</a></label>
        {s.error && <p role="alert">{s.error}</p>}
        <button disabled={pending}>Save</button>
      </form>
    </main>
  )
}
