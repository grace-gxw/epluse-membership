/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { LuwakMark } from '@/components/menu/LuwakMark'
import { PairList } from '@/components/menu/PairList'
import { ProductForm } from '@/components/menu/ProductForm'
import { placeholderImage } from '@/lib/home-data'
import { flatItems } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'
import { loadPairs } from '@/lib/site-data'

export const revalidate = 60

export default async function ProductPage({ params }: { params: Promise<{ outlet: string; product: string }> }) {
  const { outlet, product } = await params
  const id = /^\d+$/.test(product) ? Number(product) : NaN
  const page = await loadMenuPage(outlet)
  if (!page) notFound()
  const all = flatItems(page.menu)
  const m = all.find((i) => i.id === id)
  // Display-only items (cakes, pastries) and anything not sold here have no page.
  if (!m) notFound()
  // A drink with its own choices is ordered in the panel on the menu.
  if (m.panel) redirect(`/menu/${outlet}?drink=${m.id}`)

  const byId = new Map(all.map((i) => [i.id, i]))
  const pairs = (await loadPairs(outlet, m.id)).map((p) => byId.get(p)).filter((p) => !!p)
  const related = all.filter((i) => i.category === m.category && i.id !== m.id).slice(0, 4)
  const ctx = { outlet, member: page.member, pts: page.pts }

  return (
    <div className="wrap">
      <div className="dt o-pdp">
        <div className="im" data-c={m.category}><img src={m.img ?? placeholderImage(m.name)} alt={m.name} /></div>
        <div className="tx">
          <Link href={`/menu/${outlet}`} className="lb">← The menu</Link>
          <div className="lb" style={{ marginTop: 34 }}>{m.category}</div>
          <h1 className="sf">{m.name}</h1>
          {m.tag === 'signature' && <span className="lw-pd"><LuwakMark />An E+E signature</span>}
          <ProductForm m={m} ctx={ctx} outletName={page.menu.outlet.name} />
        </div>
      </div>
      <PairList title="Goes well with it" items={pairs} ctx={ctx} />
      <PairList title={`More ${m.category.toLowerCase()} worth a try`} items={related} ctx={ctx} />
    </div>
  )
}
