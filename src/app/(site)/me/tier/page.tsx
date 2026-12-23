import { Disc, Icon, Top } from '@/components/site/ui'
import { requireMember } from '@/lib/auth'
import { tierProgress, tierQuarters } from '@/lib/rewards'
import { loadBalance, loadSiteSettings } from '@/lib/site-data'
import { tierFor } from '@/lib/tiers'

export const metadata = { title: 'My tier · E+E' }

export default async function TierPage() {
  const m = await requireMember('/me/tier')
  const [{ lifetime }, { tiers, birthdayPoints }] = await Promise.all([loadBalance(m.userId), loadSiteSettings()])
  const now = tierFor(lifetime, tiers).name, rows = ['Order ahead', 'Points on every order', 'Stamp card', ...(birthdayPoints > 0 ? ['Birthday points'] : [])]
  return (
    <>
      <Top title="My tier" back="/me" />
      <div className="pad">
        <p className="ttl big">{now}</p>
        <p>{tierProgress(lifetime, tiers).text}</p>
        <p className="mut">Tiers count every point you have ever earned, so yours never goes down.</p>
        <h2 className="sec">What members get</h2>
        <div className="tbl">
          <table>
            <thead><tr><td />{tiers.map(([n, at], i) => <th key={n} scope="col" aria-current={n === now ? 'true' : undefined}><Disc n={tierQuarters(i, tiers.length)} />{n}<small>{at}</small></th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r}><th scope="row">{r}</th>{tiers.map(([n]) => <td key={n}><Icon n="check" /><span className="vh">Yes</span></td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    </>
  )
}
