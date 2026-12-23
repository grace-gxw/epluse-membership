'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'

const TICK = 15_000
/** Any answer counts, an error too: the server was reached. */
const reached = () => fetch('/favicon.svg', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(10_000) }).then(() => true, () => false)

/**
 * Loads the page's data again when rows of this table change. If the live line is down it asks every 15 seconds instead of every minute.
 * `lost`: shown while the server cannot be reached, for pages where old data is a problem.
 * `hidden`: goes on behind another tab, for pages whose title says that something waits.
 */
export function LiveRefresh({ table, filter, lost, hidden }: { table: 'orders' | 'points_ledger' | 'stamp_events'; filter?: string; lost?: string; hidden?: boolean }) {
  const router = useRouter()
  const [away, setAway] = useState(false)
  useEffect(() => {
    const sb = supabaseBrowser()
    let live = false, off = false, closed = false, ticks = 0
    // Without a connection router.refresh() turns into a full page load, which ends on the browser's own error page. So ask first.
    const go = async () => {
      ticks = 0
      if (!hidden && document.visibilityState !== 'visible') return
      off = !(await reached())
      if (closed) return
      setAway(off)
      if (!off) router.refresh()
    }
    const timer = setInterval(() => { if (!live || off || ++ticks >= 4) void go() }, TICK)
    document.addEventListener('visibilitychange', go)
    window.addEventListener('online', go)
    window.addEventListener('offline', go)
    const channel = sb.channel(`${table}:${filter}`).on('postgres_changes', { event: '*', schema: 'public', table, filter }, go).subscribe((s) => { live = s === 'SUBSCRIBED' })
    return () => {
      closed = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', go)
      window.removeEventListener('online', go)
      window.removeEventListener('offline', go)
      void sb.removeChannel(channel)
    }
  }, [router, table, filter, hidden])
  return away && lost ? <p className="lost" role="alert">{lost}</p> : null
}
