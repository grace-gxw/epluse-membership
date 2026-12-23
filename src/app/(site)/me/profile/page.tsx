import { ProfileForm } from '@/components/member/ProfileForm'
import { Top } from '@/components/site/ui'
import { requireMember } from '@/lib/auth'

export const metadata = { title: 'Profile · E+E' }

export default async function ProfilePage() {
  const m = await requireMember('/me/profile')
  return <><Top title="Profile and birthday" back="/me" /><div className="pad"><ProfileForm name={m.name} email={m.email ?? ''} birthday={m.birthday ?? ''} phone={m.phone} /></div></>
}
