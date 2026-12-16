import { safeNext } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'
import { ProfileForm } from './profile-form'

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (fileMode) return <main><h1>Join E+E Members Club</h1><p>Sign-in opens soon.</p></main>
  return <ProfileForm next={safeNext((await searchParams).next)} />
}
