import { redirect } from 'next/navigation'

/** Items had pages of their own before. They open in a panel on the menu now. */
export default async function OldProductPage({ params }: { params: Promise<{ outlet: string; product: string }> }) {
  const { outlet, product } = await params
  redirect(`/menu/${outlet}${/^\d+$/.test(product) ? `?item=${product}` : ''}`)
}
