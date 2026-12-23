'use client'
import { useActionState } from 'react'
import { profileAction, type ProfileState } from './actions'

export function ProfileForm({ next }: { next: string }) {
  const [s, action, pending] = useActionState(profileAction, {} as ProfileState)
  const was = (k: string) => { const v = s.values?.[k]; return typeof v === 'string' ? v : undefined }
  return (
    <>
      <p className="ttl big">One last thing</p>
      <p className="mut">So the counter knows what to call when your order is ready.</p>
      <form className="form" action={action}>
        <input type="hidden" name="next" value={next} />
        <label>Name<input className="inp" name="name" defaultValue={was('name')} required minLength={2} maxLength={60} autoComplete="name" /></label>
        <label>Email <small>Optional</small><input className="inp" name="email" type="email" defaultValue={was('email')} maxLength={200} autoComplete="email" /></label>
        <label>Birthday <small>Optional, for your birthday points</small><input className="inp" name="birthday" type="date" defaultValue={was('birthday')} min="1900-01-01" autoComplete="bday" /></label>
        <label className="chk"><input name="consent" type="checkbox" defaultChecked={!!was('consent')} required /><span>I agree to the <a href="/privacy" target="_blank">privacy policy</a></span></label>
        {s.error && <p className="bad" role="alert">{s.error}</p>}
        <button className="btn" disabled={pending}>Join</button>
      </form>
    </>
  )
}
