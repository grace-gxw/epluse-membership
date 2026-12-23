import { NewOrders } from '@/components/office/Board'
import { Shell } from '@/components/office/Shell'
import { StampDesk } from '@/components/office/StampDesk'
import { OutletSelect } from '@/components/office/ui'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { counterTitle, requireCounter } from '@/lib/office'
import { loadDeskRules, loadNew } from '@/lib/office-data'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export const generateMetadata = async ({ searchParams }: Props) => counterTitle('Meja stamp', (await searchParams).outlet)

export default async function StampPage({ searchParams }: Props) {
  const { staff, outlets, outlet } = await requireCounter((await searchParams).outlet)
  if (!outlet) return <Shell staff={staff} page="stamp"><p>Akun ini belum punya outlet. Minta manajemen menambahkannya.</p></Shell>
  const [rules, waiting] = await Promise.all([loadDeskRules(), loadNew(outlet.id)])
  return (
    <Shell staff={staff} page="stamp" outlet={outlet}>
      <LiveRefresh table="orders" filter={`outlet_id=eq.${outlet.id}`} lost="Tidak ada koneksi. Struk dan penukaran belum bisa disimpan." hidden />
      <NewOrders key={`new-${outlet.id}`} orders={waiting} />
      <div className="hd">
        <h1>Meja stamp</h1>
        {outlets.length > 1 && <OutletSelect outlets={outlets} value={outlet.id} />}
        <p>Untuk pembelian di kasir: tambah stamp dan poin dari struk, atau tukar hadiah member.</p>
      </div>
      <StampDesk key={outlet.id} outlet={outlet} rules={rules} />
    </Shell>
  )
}
