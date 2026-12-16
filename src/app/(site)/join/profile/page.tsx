import { safeNext } from '@/lib/auth'
import { ProfileForm } from './profile-form'

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <ProfileForm next={safeNext((await searchParams).next)} />
}
