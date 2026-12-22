import Link from 'next/link'
import { ProfileForm } from '@/components/member/ProfileForm'
import { requireMember } from '@/lib/auth'

export const metadata = { title: 'My details · E+E' }

export default async function ProfilePage() {
  const m = await requireMember('/me/profile')
  return (
    <div className="wrap pgx acc ac-narrow">
      <Link href="/me" className="ac-back">← My pass</Link>
      <h1 className="sf">My details</h1>
      <ProfileForm name={m.name} email={m.email ?? ''} birthday={m.birthday ?? ''} phone={m.phone} />
    </div>
  )
}
