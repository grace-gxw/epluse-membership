import 'server-only'
import type { Member } from './auth'
import { jakartaDate } from './slots'
import type { supabaseAdmin } from './supabase/admin'
import { supabaseServer } from './supabase/server'
import { tierFor } from './tiers'

export type PointsEntry = { at: string; kind: string; points: number; outlet: string | null; orderRef: string | null; receiptNo: string | null; note: string | null }
export type StampEntry = { at: string; kind: 'stamp' | 'redeem'; qty: number; outlet: string }
/** 'unknown': no birthday filled in. 'later': not this month. */
export type Birthday = 'unknown' | 'later' | 'claimable' | 'claimed'

/** Points, stamps and tier of one member, through the client of whoever is asking. */
export async function loadBalances(sb: typeof supabaseAdmin | Awaited<ReturnType<typeof supabaseServer>>, userId: string) {
  const [bal, set] = await Promise.all([sb.rpc('member_balance', { p_member: userId }).single(), sb.from('settings').select('stamp_goal, tiers').single()])
  if (bal.error || set.error) throw new Error((bal.error ?? set.error)!.message)
  const b = bal.data
  return {
    points: { balance: b.balance, lifetime: b.lifetime, stamps: b.stamps, stampGoal: set.data.stamp_goal, nextExpiryAt: b.next_expiry_at as string | null, nextExpiryPoints: b.next_expiry_points },
    tier: tierFor(b.lifetime, set.data.tiers as [string, number][]),
  }
}

/** Whether this year's birthday reward is there, still to come or already had. */
export async function birthdayOf(sb: Awaited<ReturnType<typeof supabaseServer>>, member: Member): Promise<Birthday> {
  const today = jakartaDate(new Date())
  const claim = await sb.from('reward_claims').select('period').eq('member_id', member.userId).eq('kind', 'birthday').eq('period', today.slice(0, 4)).maybeSingle()
  if (claim.error) throw new Error(claim.error.message)
  return claim.data ? 'claimed' : !member.birthday ? 'unknown' : member.birthday.slice(5, 7) === today.slice(5, 7) ? 'claimable' : 'later'
}

/** What the member pages show, read as the member: the database gives them only their own rows. */
export async function loadMe(member: Member) {
  const sb = await supabaseServer()
  const [balances, ledger, stamps, birthday] = await Promise.all([
    loadBalances(sb, member.userId),
    sb.from('points_ledger').select('created_at, kind, points, receipt_no, note, outlet:outlets(name), order:orders(ref)').eq('member_id', member.userId).order('id', { ascending: false }).limit(50),
    sb.from('stamp_events').select('created_at, kind, qty, outlet:outlets(name)').eq('member_id', member.userId).order('id', { ascending: false }).limit(50),
    birthdayOf(sb, member),
  ])
  for (const r of [ledger, stamps]) if (r.error) throw new Error(r.error.message)
  return {
    member, ...balances, birthday,
    history: ledger.data!.map((l): PointsEntry => ({ at: l.created_at, kind: l.kind, points: l.points, outlet: l.outlet?.name ?? null, orderRef: l.order?.ref ?? null, receiptNo: l.receipt_no, note: l.note })),
    stampHistory: stamps.data!.map((e): StampEntry => ({ at: e.created_at, kind: e.kind as StampEntry['kind'], qty: e.qty, outlet: e.outlet.name })),
  }
}
