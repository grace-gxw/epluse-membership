import { notFound } from 'next/navigation'
import { MenuView } from '@/components/menu/MenuView'
import { flatItems } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'

export const revalidate = 60

export default async function MenuPage({ params, searchParams }: { params: Promise<{ outlet: string }>; searchParams: Promise<{ drink?: string }> }) {
  const { outlet } = await params
  const { drink } = await searchParams
  const page = await loadMenuPage(outlet)
  if (!page) notFound()
  // A link from the home page (?drink=<id>) opens that drink's panel on arrival.
  const want = Number(drink)
  const open = flatItems(page.menu).find((i) => i.id === want && i.panel && i.available)?.id ?? null
  return <MenuView menu={page.menu} ctx={{ outlet, member: page.member, pts: page.pts }} openDrink={open} />
}
