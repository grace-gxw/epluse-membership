import { StoreList } from '@/components/menu/StoreList'
import { Top } from '@/components/site/ui'
import { safeNext } from '@/lib/auth'
import { loadOutlets, loadQueue } from '@/lib/site-data'
import { closedText, hoursText, waitMinutes } from '@/lib/store-view'
import { favourites, hoursOf, lastOutlet } from '@/lib/stores'

export const metadata = { title: 'Pickup store · E+E' }

export default async function StoresPage({ searchParams }: { searchParams: Promise<{ next?: string; item?: string }> }) {
  const [asked, outlets] = await Promise.all([searchParams, loadOutlets()])
  const [queues, liked, last] = await Promise.all([Promise.all(outlets.map((o) => loadQueue(o.id))), favourites(outlets), lastOutlet(outlets)])
  const now = new Date(), next = safeNext(asked.next)
  const stores = outlets.map((o, i) => {
    const h = hoursOf(o)
    return { id: o.id, name: o.name, place: `${o.short_name}, ${o.city}`, fav: liked.includes(o.id),
      lines: [closedText(h, now) ?? `About ${waitMinutes(o.lead_minutes, queues[i])} minutes`, hoursText(h)].filter((x) => x !== null) }
  }).sort((a, b) => Number(b.fav) - Number(a.fav))
  return (
    <>
      <Top title="Select your pickup store" back={next} />
      <div className="pad"><StoreList stores={stores} current={last?.id ?? null} next={next} item={/^\d+$/.test(asked.item ?? '') ? Number(asked.item) : null} /></div>
    </>
  )
}
