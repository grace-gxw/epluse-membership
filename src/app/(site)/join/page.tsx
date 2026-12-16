import { safeNext } from '@/lib/auth'
import { JoinForm } from './join-form'

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <JoinForm next={safeNext((await searchParams).next)} />
}
