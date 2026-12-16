import { getMember } from '@/lib/auth'
import { greeting } from '@/lib/greeting'
import { buildHome } from '@/lib/home-data'
import { loadBalance, loadCategories, loadOutletPrices, loadOutlets, loadProducts, loadSiteSettings } from '@/lib/site-data'
import { tierFor } from '@/lib/tiers'
import { DayAtEE } from '@/components/home/DayAtEE'
import { Hero } from '@/components/home/Hero'
import { Invitation } from '@/components/home/Invitation'
import { MemberBar } from '@/components/home/MemberBar'
import { OutletPicker } from '@/components/home/OutletPicker'
import { Perks } from '@/components/home/Perks'
import { RunningBand } from '@/components/home/RunningBand'
import { StampTeaser } from '@/components/home/StampTeaser'
import { SweetMoments } from '@/components/home/SweetMoments'
import { TheIndex } from '@/components/home/TheIndex'

export default async function Home() {
  const outlets = await loadOutlets()
  const [categories, products, priceSets, settings, gate] = await Promise.all([
    loadCategories(), loadProducts(), Promise.all(outlets.map((o) => loadOutletPrices(o.id))), loadSiteSettings(), getMember(),
  ])
  const home = buildHome({ outlets, categories, products, prices: priceSets.flat() })
  const m = gate.kind === 'member' ? gate.member : null
  const bal = m ? await loadBalance(m.userId) : null
  const tier = bal ? tierFor(bal.lifetime, settings.tiers).name : ''

  return (
    <>
      {m && bal && <MemberBar greeting={greeting(new Date())} first={m.name.split(' ')[0]} tier={tier} balance={bal.balance} stamps={bal.stamps} goal={settings.stampGoal} />}
      <Hero member={!!m} welcomePoints={settings.welcomePoints} />
      <RunningBand />
      <SweetMoments home={home} defaultOutlet={outlets[0]?.id ?? 'gmp'} />
      <OutletPicker outlets={home.outlets} />
      <DayAtEE />
      <StampTeaser goal={settings.stampGoal} stamps={bal ? bal.stamps : null} />
      <Perks settings={settings} photos={home.photos.perk} member={bal ? { tier, lifetime: bal.lifetime } : null} />
      <TheIndex home={home} defaultOutlet={outlets[0]?.id ?? 'gmp'} />
      <Invitation photo={home.photos.invite} welcomePoints={settings.welcomePoints} member={!!m} />
    </>
  )
}
