'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { updateProfile } from '@/app/(site)/me/actions'
import { errorMessage } from '@/lib/errors'
import { toast } from '@/lib/toast'

export function ProfileForm({ name, email, birthday, phone }: { name: string; email: string; birthday: string; phone: string }) {
  const router = useRouter()
  const [problem, setProblem] = useState('')
  const [pending, start] = useTransition()
  const save = (form: FormData) => start(async () => {
    const r = await updateProfile(Object.fromEntries(form)).catch(() => ({ ok: false as const, error: '' }))
    setProblem(r.ok ? '' : errorMessage(r.error))
    if (r.ok) { toast('Saved'); router.refresh() }
  })
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); save(new FormData(e.currentTarget)) }}>
      <label>Name<input className="inp" name="name" defaultValue={name} required minLength={2} maxLength={60} autoComplete="name" /></label>
      <label>Email <small>Optional</small><input className="inp" name="email" type="email" defaultValue={email} maxLength={200} autoComplete="email" /></label>
      <label>Birthday <small>Optional, for your birthday points</small><input className="inp" name="birthday" type="date" defaultValue={birthday} min="1900-01-01" autoComplete="bday" /></label>
      <label>Phone number <small>You log in with it, so it cannot be changed here</small><input className="inp" value={phone} readOnly /></label>
      {problem && <p className="bad" role="alert">{problem}</p>}
      <button className="btn" disabled={pending}>Save</button>
    </form>
  )
}
