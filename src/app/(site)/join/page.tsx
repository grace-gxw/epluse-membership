import { safeNext } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'
import { JoinForm } from './join-form'

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (fileMode) return <div className="wrap pgx acc ac-narrow"><h1 className="sf">Join E+E Members Club</h1><p>Sign-in opens soon.</p></div>
  return <JoinForm next={safeNext((await searchParams).next)} />
}
