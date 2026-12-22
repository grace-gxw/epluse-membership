'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { signOut, updateProfile } from '@/app/(site)/me/actions'
import { errorMessage } from '@/lib/errors'

export function ProfileForm({ name, email, birthday, phone }: { name: string; email: string; birthday: string; phone: string }) {
  const router = useRouter()
  const [message, setMessage] = useState<{ bad: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const save = (form: FormData) => start(async () => {
    const r = await updateProfile(Object.fromEntries(form)).catch(() => ({ ok: false as const, error: '' }))
    setMessage(r.ok ? { bad: false, text: 'Saved.' } : { bad: true, text: errorMessage(r.error) })
    if (r.ok) router.refresh()
  })
  return (
    <>
      <form className="ac-form" onSubmit={(e) => { e.preventDefault(); save(new FormData(e.currentTarget)) }}>
        <label>Name<input className="inp" name="name" defaultValue={name} required minLength={2} maxLength={60} autoComplete="name" /></label>
        <label>Email <small>Optional</small><input className="inp" name="email" type="email" defaultValue={email} maxLength={200} autoComplete="email" /></label>
        <label>Birthday <small>Optional. For your birthday reward.</small><input className="inp" name="birthday" type="date" defaultValue={birthday} min="1900-01-01" autoComplete="bday" /></label>
        <label>Phone number <small>You sign in with it, so it cannot be changed here.</small><input className="inp" value={phone} readOnly /></label>
        <button className="btn" disabled={pending}>Save</button>
        <p className={'ac-msg' + (message?.bad ? ' bad' : '')} role="status">{message?.text}</p>
      </form>
      <section><h2>Sign out</h2><form action={signOut}><button className="btn al">Sign out on this device</button></form></section>
    </>
  )
}
