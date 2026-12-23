import { Top } from '@/components/site/ui'
import { safeNext } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'
import { ProfileForm } from './profile-form'

export const metadata = { title: 'Your details · E+E' }

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <><Top title="Your details" back="/home" /><div className="pad">{fileMode ? <p className="note">Log in opens soon.</p> : <ProfileForm next={safeNext((await searchParams).next)} />}</div></>
}
