import { Catalogue } from '@/components/office/Catalogue'
import { Shell } from '@/components/office/Shell'
import { requireManagement } from '@/lib/office'
import { loadCatalogue } from '@/lib/office-data'

export const metadata = { title: 'Katalog · Manajemen E+E' }

export default async function CataloguePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, { staff, outlets } = await requireManagement()
  const outlet = outlets.find((o) => o.id === q.outlet) ?? outlets[0]
  return <Shell staff={staff} page="catalogue"><Catalogue data={await loadCatalogue(outlet.id)} outlet={outlet} outlets={outlets} /></Shell>
}
