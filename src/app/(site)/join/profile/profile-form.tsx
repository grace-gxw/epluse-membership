'use client'
import { useActionState } from 'react'
import { profileAction, type ProfileState } from './actions'

export function ProfileForm({ next }: { next: string }) {
  const [s, action, pending] = useActionState(profileAction, {} as ProfileState)
  const was = (k: string) => { const v = s.values?.[k]; return typeof v === 'string' ? v : undefined }
  return (
    <div className="wrap pgx acc ac-narrow">
      <h1 className="sf">Your details</h1>
      <form className="ac-form" action={action}>
        <input type="hidden" name="next" value={next} />
        <label>Name<input className="inp" name="name" defaultValue={was('name')} required minLength={2} maxLength={60} autoComplete="name" /></label>
        <label>Email <small>Optional</small><input className="inp" name="email" type="email" defaultValue={was('email')} maxLength={200} autoComplete="email" /></label>
        <label>Birthday <small>Optional. For your birthday reward.</small><input className="inp" name="birthday" type="date" defaultValue={was('birthday')} min="1900-01-01" autoComplete="bday" /></label>
        <label className="ac-check"><input name="consent" type="checkbox" defaultChecked={!!was('consent')} required /><span>I agree to the <a href="/privacy" target="_blank">privacy policy</a></span></label>
        {s.error && <p className="ac-msg bad" role="alert">{s.error}</p>}
        <button className="btn" disabled={pending}>Get my pass</button>
      </form>
    </div>
  )
}
