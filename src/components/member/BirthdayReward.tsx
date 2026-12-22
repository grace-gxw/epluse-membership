'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { claimBirthday } from '@/app/(site)/me/actions'
import { errorMessage } from '@/lib/errors'
import type { Birthday } from '@/lib/member-data'

const TEXT: Record<Birthday, string> = {
  unknown: 'Add your birthday and we save a reward for that month.',
  later: 'A reward is waiting for your birthday month.',
  claimable: 'It is your month. Your birthday reward is ready.',
  claimed: 'You had this year’s reward. See you next birthday.',
}

export function BirthdayReward({ state }: { state: Birthday }) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [pending, start] = useTransition()
  const claim = () => start(async () => {
    const r = await claimBirthday().catch(() => ({ ok: false as const, error: '' }))
    setMessage(r.ok ? `${r.points} points added.` : errorMessage(r.error))
    if (r.ok || r.error) router.refresh() // not when nothing came back: see LiveRefresh
  })
  return (
    <section><h2>Birthday</h2>
      <div className="ac-line"><p>{TEXT[state]}</p>
        {state === 'claimable' && <button className="btn" disabled={pending} onClick={claim}>Add it to my points</button>}
        {state === 'unknown' && <Link className="btn al" href="/me/profile">Add my birthday</Link>}
      </div>
      <p className="ac-msg" role="status">{message}</p>
    </section>
  )
}
