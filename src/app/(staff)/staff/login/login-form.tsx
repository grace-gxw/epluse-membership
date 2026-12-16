'use client'
import { useActionState } from 'react'
import { staffLoginAction } from './actions'

export function StaffLoginForm() {
  const [s, action, pending] = useActionState(staffLoginAction, {} as { error?: string })
  return (
    <main>
      <h1>Staff sign in</h1>
      <form action={action}>
        <label>Email <input name="email" type="email" autoComplete="username" required /></label>
        <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
        {s.error && <p role="alert">{s.error}</p>}
        <button disabled={pending}>Sign in</button>
      </form>
    </main>
  )
}
