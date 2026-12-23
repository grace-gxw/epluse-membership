import Link from 'next/link'
import { Hours } from '@/components/office/Hours'
import { Rules } from '@/components/office/Rules'
import { Shell } from '@/components/office/Shell'
import { Team } from '@/components/office/Team'
import { requireManagement } from '@/lib/office'
import { loadSettings } from '@/lib/office-data'

export const metadata = { title: 'Pengaturan · Manajemen E+E' }

const TABS = [['rules', 'Poin dan stamp'], ['hours', 'Jam buka'], ['accounts', 'Akun']] as const

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, { staff } = await requireManagement(), s = await loadSettings()
  const tab = TABS.find(([k]) => k === q.tab)?.[0] ?? 'rules'
  return (
    <Shell staff={staff} page="settings">
      <div className="hd"><h1>Pengaturan</h1></div>
      <div className="tabs">{TABS.map(([k, t]) => <Link key={k} href={`/office/settings?tab=${k}`} aria-current={k === tab ? 'page' : undefined}>{t}</Link>)}</div>
      {tab === 'rules' && <Rules rules={s.rules} />}
      {tab === 'hours' && <Hours outlets={s.outlets} />}
      {tab === 'accounts' && <Team team={s.team} outlets={s.outlets} me={staff.userId} />}
    </Shell>
  )
}
