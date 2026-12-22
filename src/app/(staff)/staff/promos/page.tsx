import { Promos } from '@/components/office/Promos'
import { Shell } from '@/components/office/Shell'
import { requireManagement } from '@/lib/office'
import { loadCatalogue, loadPromos } from '@/lib/office-data'
import { jakartaDate } from '@/lib/slots'

export const metadata = { title: 'Promo · Manajemen E+E' }

export default async function PromosPage() {
  const { staff, outlets } = await requireManagement()
  const [promos, { products }] = await Promise.all([loadPromos(), loadCatalogue(outlets[0].id)])
  return <Shell staff={staff} page="promos"><Promos promos={promos} items={products.map((p) => ({ id: p.id, name: p.name, onMenu: !p.archived && p.kind !== 'display' }))} outlets={outlets} today={jakartaDate(new Date())} /></Shell>
}
