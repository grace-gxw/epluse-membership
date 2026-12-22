import { safeNext } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'
import { ProfileForm } from './profile-form'

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (fileMode) return <div className="wrap pgx acc ac-narrow"><h1 className="sf">Join E+E Members Club</h1><p>Sign-in opens soon.</p></div>
  return <ProfileForm next={safeNext((await searchParams).next)} />
}
