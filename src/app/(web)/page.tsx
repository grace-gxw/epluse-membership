import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { cache } from 'react'
import { Club } from '@/components/web/Club'
import { Footer } from '@/components/web/Footer'
import { GetApp } from '@/components/web/GetApp'
import { Header } from '@/components/web/Header'
import { Hero } from '@/components/web/Hero'
import { Menu } from '@/components/web/Menu'
import { Offers } from '@/components/web/Offers'
import { Outlets } from '@/components/web/Outlets'
import { Cups, Kitchen } from '@/components/web/Pictured'
import { siteUrl } from '@/lib/hosts'
import { cityList, count, loadWeb, PHOTOS } from '@/lib/web-data'

// Reading the request also keeps this page fresh: offers start and stop by themselves, and prices are never old.
const load = cache(async () => {
  const h = await headers(), here = `${h.get('x-forwarded-proto')?.split(',')[0] ?? 'http'}://${h.get('host')}`
  return { data: await loadWeb(), web: new URL(siteUrl('web'), here), app: new URL(siteUrl('app'), here) }
})

export async function generateMetadata(): Promise<Metadata> {
  const { data: { outlets }, web } = await load()
  const title = 'E+E Coffee Kitchen: coffee, matcha and good food in Jakarta'
  const description = `Coffee, matcha, plates and cakes at ${count(outlets.length)} E+E outlets in ${cityList(outlets)}. Order ahead from your phone and collect.`
  const { src: url, w: width, h: height, alt } = PHOTOS.share
  return { metadataBase: web, title, description, alternates: { canonical: '/' },
    openGraph: { type: 'website', siteName: 'E+E Coffee Kitchen', title, description, url: '/', images: [{ url, width, height, alt }] }, twitter: { card: 'summary_large_image' } }
}

export default async function Landing() {
  const { data: d, app } = await load()
  return (
    <>
      <Header offers={!!d.season} />
      <main id="top">
        <Hero outlets={d.outlets.length} cups={!!d.cups.length} />
        <Offers season={d.season} offers={d.offers} />
        <Cups cups={d.cups} />
        <Kitchen plates={d.plates} />
        <Menu menu={d.menu} varies={d.varies} />
        <Club settings={d.settings} />
        <GetApp url={app.href} />
        <Outlets outlets={d.outlets} />
      </main>
      <Footer />
    </>
  )
}
