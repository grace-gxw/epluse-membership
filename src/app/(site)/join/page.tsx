import { safeNext } from '@/lib/auth'
import { fileMode } from '@/lib/file-data'
import { JoinForm } from './join-form'

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (fileMode) return <main><h1>Join E+E Members Club</h1><p>Sign-in opens soon.</p></main>
  return <JoinForm next={safeNext((await searchParams).next)} />
}
