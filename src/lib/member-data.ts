import 'server-only'
import type { Member } from './auth'
import { loadSiteSettings } from './site-data'
import { jakartaDate } from './slots'
import { supabaseServer } from './supabase/server'
import { tierFor } from './tiers'

export type PointsEntry = { at: string; kind: string; points: number; outlet: string | null; orderRef: string | null; receiptNo: string | null; note: string | null }
export type StampEntry = { at: string; kind: 'stamp' | 'redeem'; qty: number; outlet: string }
/** 'unknown': no birthday filled in. 'later': not this month. */
export type Birthday = 'unknown' | 'later' | 'claimable' | 'claimed'

/** What the member pages show, read as the member: the database gives them only their own rows. */
export async function loadMe(member: Member) {
  const sb = await supabaseServer()
  const today = jakartaDate(new Date())
  const [bal, ledger, stamps, claim, s] = await Promise.all([
    sb.rpc('member_balance', { p_member: member.userId }).single(),
    sb.from('points_ledger').select('created_at, kind, points, receipt_no, note, outlet:outlets(name), order:orders(ref)').eq('member_id', member.userId).order('id', { ascending: false }).limit(50),
    sb.from('stamp_events').select('created_at, kind, qty, outlet:outlets(name)').eq('member_id', member.userId).order('id', { ascending: false }).limit(50),
    sb.from('reward_claims').select('period').eq('member_id', member.userId).eq('kind', 'birthday').eq('period', today.slice(0, 4)).maybeSingle(),
    loadSiteSettings(),
  ])
  for (const r of [bal, ledger, stamps, claim]) if (r.error) throw new Error(r.error.message)
  const b = bal.data!
  const birthday: Birthday = claim.data ? 'claimed' : !member.birthday ? 'unknown' : member.birthday.slice(5, 7) === today.slice(5, 7) ? 'claimable' : 'later'
  return {
    member,
    points: { balance: b.balance, lifetime: b.lifetime, stamps: b.stamps, stampGoal: s.stampGoal, nextExpiryAt: b.next_expiry_at as string | null, nextExpiryPoints: b.next_expiry_points },
    tier: tierFor(b.lifetime, s.tiers),
    birthday,
    history: ledger.data!.map((l): PointsEntry => ({ at: l.created_at, kind: l.kind, points: l.points, outlet: l.outlet?.name ?? null, orderRef: l.order?.ref ?? null, receiptNo: l.receipt_no, note: l.note })),
    stampHistory: stamps.data!.map((e): StampEntry => ({ at: e.created_at, kind: e.kind as StampEntry['kind'], qty: e.qty, outlet: e.outlet.name })),
  }
}
