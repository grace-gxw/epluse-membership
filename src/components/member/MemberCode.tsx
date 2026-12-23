import type { Member } from '@/lib/auth'
import { memberQr } from '@/lib/qr'
import { Qr } from './Qr'

/** What the cashier scans. */
export function MemberCode({ m }: { m: Pick<Member, 'name' | 'code'> }) {
  return (
    <div className="c">
      <p className="mut">Show this at the counter to collect points and stamps.</p>
      <Qr text={memberQr(m.code)} label="Your member code" />
      <p className="ttl">{m.name}</p><p className="mut">{m.code}</p>
    </div>
  )
}
