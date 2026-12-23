'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@/components/site/ui'
import { useBag } from '@/lib/bag'
import { FAVOURITES, LAST_OUTLET, remember } from '@/lib/device'

type Store = { id: string; name: string; place: string; lines: string[]; fav: boolean }

/** Pick a store. `next` is the screen that asked: the rewards come back to themselves, checkout only when the store stays the same, the rest opens the menu. */
export function StoreList({ stores, current, next, item }: { stores: Store[]; current: string | null; next: string; item: number | null }) {
  const router = useRouter()
  const [bag, dispatch] = useBag()
  const [liked, setLiked] = useState(() => stores.filter((s) => s.fav).map((s) => s.id))

  const pick = (id: string) => {
    const go = (to: string) => { remember(LAST_OUTLET, id); router.push(to) }
    if (next === '/me/rewards') return go(next)
    if (bag.lines.length > 0 && bag.outlet !== id) return dispatch({ type: 'ask', outlet: id })
    go(next === '/checkout' ? next : `/menu/${id}${item ? `?item=${item}` : ''}`)
  }
  const like = (id: string) => {
    const now = liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id]
    setLiked(now)
    remember(FAVOURITES, now.join('.'))
  }
  return (
    <ul>
      {stores.map((s) => (
        <li key={s.id} className={'shop' + (s.id === current ? ' on' : '')}>
          <button type="button" aria-current={s.id === current ? 'true' : undefined} onClick={() => pick(s.id)}><b>{s.name}</b><span className="mut sm">{s.place}</span><span className="sm">{s.lines.join(' · ')}</span></button>
          <button type="button" className="ic" aria-pressed={liked.includes(s.id)} aria-label={`Favourite ${s.name}`} onClick={() => like(s.id)}><Icon n="heart" /></button>
        </li>
      ))}
    </ul>
  )
}
