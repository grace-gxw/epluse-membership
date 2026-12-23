'use client'
/* eslint-disable @next/next/no-img-element */
import { useActionState, useState } from 'react'
import { LOGO } from '@/content/brand'

type Done = { error?: string }

export function LoginForm({ title, hint, action: signIn }: { title: string; hint: string; action: (_: Done, form: FormData) => Promise<Done> }) {
  const [s, action, pending] = useActionState(signIn, {} as Done)
  const [email, setEmail] = useState('') // a form that failed would come back empty
  return (
    <main className="login">
      <form action={action}>
        <img className="logo" src={LOGO} alt="E+E Coffee Kitchen" />
        <h1>{title}</h1>
        <label>Email<input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Kata sandi<input name="password" type="password" autoComplete="current-password" required /></label>
        <p className="err" role="alert">{s.error}</p>
        <button className="btn" disabled={pending}>Masuk</button>
        <p className="hint">{hint}</p>
      </form>
    </main>
  )
}
