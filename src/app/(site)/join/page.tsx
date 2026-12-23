/* eslint-disable @next/next/no-img-element */
import { redirect } from 'next/navigation'
import { Top } from '@/components/site/ui'
import { LOGO } from '@/content/brand'
import { getMember, safeNext } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'
import { JoinForm } from './join-form'

export const metadata = { title: 'Log in or join · E+E' }

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [asked, gate] = await Promise.all([searchParams, getMember()]), next = safeNext(asked.next)
  if (gate.kind !== 'anon') redirect(gate.kind === 'member' ? next : `/join/profile?next=${encodeURIComponent(next)}`)
  return (
    <>
      <Top title="Log in or join" back="/home" />
      <div className="pad join">
        <img className="logo" src={LOGO} width={168} height={60} alt="E+E Coffee Kitchen" />
        {fileMode ? <><p className="ttl big">Good days start here</p><p className="mut">Log in opens soon.</p></> : <JoinForm next={next} />}
      </div>
    </>
  )
}
