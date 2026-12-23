'use client'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { claimBirthday } from '@/app/(site)/me/actions'
import { errorMessage } from '@/lib/errors'
import { toast } from '@/lib/toast'

export function ClaimBirthday({ points }: { points: number }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const claim = () => start(async () => {
    const r = await claimBirthday().catch(() => ({ ok: false as const, error: '' }))
    toast(r.ok ? `${r.points} points added` : errorMessage(r.error), 3000)
    if (r.ok || r.error) router.refresh() // not when nothing came back: see LiveRefresh
  })
  return <button type="button" className="btn" disabled={pending} onClick={claim}>Claim {points} points</button>
}
