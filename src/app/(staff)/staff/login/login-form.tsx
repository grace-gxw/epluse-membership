'use client'
/* eslint-disable @next/next/no-img-element */
import { useActionState, useState } from 'react'
import { LOGO } from '@/content/home'
import { staffLoginAction } from './actions'

export function StaffLoginForm() {
  const [s, action, pending] = useActionState(staffLoginAction, {} as { error?: string })
  const [email, setEmail] = useState('') // a form that failed would come back empty
  return (
    <main className="login">
      <form action={action}>
        <img className="logo" src={LOGO} alt="E+E Coffee Kitchen" />
        <h1>Masuk staf</h1>
        <label>Email<input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Kata sandi<input name="password" type="password" autoComplete="current-password" required /></label>
        <p className="err" role="alert">{s.error}</p>
        <button className="btn" disabled={pending}>Masuk</button>
        <p className="hint">Untuk staf outlet dan manajemen. Akun dibuat oleh manajemen.</p>
      </form>
    </main>
  )
}
