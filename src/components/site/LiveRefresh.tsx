'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'

const TICK = 15_000

/** Loads the page's data again when rows of this table change. If the live line is down it asks every 15 seconds instead of every minute. */
export function LiveRefresh({ table, filter }: { table: 'orders' | 'points_ledger' | 'stamp_events'; filter?: string }) {
  const router = useRouter()
  useEffect(() => {
    const sb = supabaseBrowser()
    let live = false, ticks = 0
    const go = () => { ticks = 0; if (document.visibilityState === 'visible') router.refresh() }
    const timer = setInterval(() => { if (!live || ++ticks >= 4) go() }, TICK)
    document.addEventListener('visibilitychange', go)
    const channel = sb.channel(`${table}:${filter}`).on('postgres_changes', { event: '*', schema: 'public', table, filter }, go).subscribe((s) => { live = s === 'SUBSCRIBED' })
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', go); void sb.removeChannel(channel) }
  }, [router, table, filter])
  return null
}
