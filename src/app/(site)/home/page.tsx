/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { AddPair } from '@/components/home/AddPair'
import { Slides, type Slide } from '@/components/home/Slides'
import { MemberCode } from '@/components/member/MemberCode'
import { CardFront } from '@/components/member/StampCard'
import { Price } from '@/components/menu/Price'
import { AgainButton } from '@/components/orders/AgainButton'
import { LiveRefresh } from '@/components/site/LiveRefresh'
import { storesHref } from '@/components/site/nav'
import { SheetButton } from '@/components/site/Sheet'
import { Disc, Icon, Photo } from '@/components/site/ui'
import { LOGO, STAMP_CUPS } from '@/content/brand'
import { NEW_IDS, PAIR_IDS, SLIDES } from '@/content/home'
import { getMember } from '@/lib/auth'
import { birthdayOf } from '@/lib/member-data'
import { flatItems } from '@/lib/menu'
import { loadMenuPage } from '@/lib/menu-data'
import { rp } from '@/lib/money'
import { isActive, liveText, orderNames, stageOf } from '@/lib/order-view'
import { loadMyOrders } from '@/lib/orders'
import { howText, periodText, startsText } from '@/lib/promo-text'
import { waiting } from '@/lib/rewards'
import { loadBalance, loadBanners, loadOutletPrices, loadOutlets, loadProducts, loadPromoRows, loadQueue, loadSiteSettings } from '@/lib/site-data'
import { jakartaDate } from '@/lib/slots'
import { closedText, waitMinutes } from '@/lib/store-view'
import { hoursOf, lastOutlet, orderMinutes } from '@/lib/stores'
import { supabaseServer } from '@/lib/supabase/server'

export default async function Home() {
  const now = new Date()
  const [outlets, products, settings, banners, promoRows, gate] = await Promise.all([loadOutlets(), loadProducts(), loadSiteSettings(), loadBanners('app', now), loadPromoRows(), getMember()])
  const m = gate.kind === 'member' ? gate.member : null
  const [bal, orders, birthday, picked] = await Promise.all([
    m ? loadBalance(m.userId) : null, m ? loadMyOrders(m.userId, 20) : [], m ? birthdayOf(await supabaseServer(), m) : 'unknown' as const, lastOutlet(outlets),
  ])
  const outlet = picked ?? outlets.find((o) => o.id === orders[0]?.outlet.id) ?? null
  const active = orders.filter((o) => isActive(o.status)), usual = orders.find((o) => o.status === 'completed' && o.items.some((i) => !i.free))
  const [page, queue, everywhere, left] = await Promise.all([
    outlet ? loadMenuPage(outlet.id) : null, outlet ? loadQueue(outlet.id) : null,
    outlet ? [] : Promise.all(outlets.map((o) => loadOutletPrices(o.id))).then((x) => x.flat()), Promise.all(active.map((o) => orderMinutes(o, outlets, products))),
  ])
  const menu = page ? flatItems(page.menu) : []

  /** Prices of the chosen outlet. While none is chosen: the lowest of all, with "from" when they differ. */
  const mini = (id: number) => {
    const p = products.find((x) => x.id === id), here = menu.find((x) => x.id === id)
    if (outlet ? !here : !p) return null
    const prices = everywhere.filter((r) => r.product_id === id && r.available).map((r) => r.price)
    if (!outlet && !prices.length) return null
    const low = Math.min(...prices)
    return {
      id, name: (here ?? p)!.name, img: here ? here.img : p!.image_path, href: outlet ? `/menu/${outlet.id}?item=${id}` : storesHref({ item: id }),
      price: here ? (here.available ? <Price m={here} member={!!m} /> : 'Sold out today') : (Math.max(...prices) > low ? 'from ' : '') + rp(low),
    }
  }
  const minis = (ids: number[]) => ids.map(mini).filter((x) => !!x)
  const row = (ids: number[]) => (
    <ul className="hs">{minis(ids).map((x) => <li key={x.id} className="mini"><Link href={x.href}><Photo src={x.img} /><b>{x.name}</b><span className="mut sm">{x.price}</span></Link></li>)}</ul>
  )

  const slides = SLIDES.flatMap((s): Slide[] => {
    if ('img' in s) return [{ ...s, href: outlet ? `/menu/${outlet.id}` : '/stores' }]
    const p = mini(s.product)
    return p?.img ? [{ img: p.img, title: p.name, text: s.text, href: p.href, dark: true }] : []
  })
  const goal = settings.stampGoal, stamps = bal?.stamps ?? 0, free = Math.floor(stamps / goal), rest = goal - stamps
  const pair = minis(PAIR_IDS), both = PAIR_IDS.map((id) => menu.find((x) => x.id === id)).filter((x) => !!x?.available)
  const today = jakartaDate(now)

  return (
    <>
      {m && active.length > 0 && <LiveRefresh table="orders" filter={`member_id=eq.${m.userId}`} />}
      <Slides slides={slides} />
      <section className="wel">
        <div className="row sp"><h1>{m ? `Welcome back, ${m.name.split(' ')[0]}` : 'Good days start here'}</h1><img className="logo" src={LOGO} width={84} height={30} alt="E+E Coffee Kitchen" /></div>
        {m && bal ? (
          <div className="stats">
            <Link href="/me/rewards">Points<b>{bal.balance}</b></Link><Link href="/me/rewards?tab=mine">Rewards<b>{waiting(stamps, goal, birthday, settings.birthdayPoints)}</b></Link><Link href="/card">Stamps<b>{stamps}</b></Link>
          </div>
        ) : <>
          <p className="mut">{settings.welcomePoints > 0 ? `Join and get ${settings.welcomePoints} points to start.` : 'Collect points on every order.'}</p>
          <Link className="btn" href={gate.kind === 'needs_profile' ? '/join/profile' : '/join'}>{gate.kind === 'needs_profile' ? 'Finish joining' : 'Log in or join'}</Link>
        </>}
      </section>

      {active.map((o, i) => {
        const t = liveText(o, left[i])
        return <Link key={o.id} className="live" href={`/orders/${o.ref}`}><Disc n={(stageOf(o.status) ?? -1) + 1} /><span className="grow"><b>{t.title}</b><small>{t.text}</small></span><Icon n="next" /></Link>
      })}

      <div className="tiles">
        <Link className="tile" href={outlet ? `/menu/${outlet.id}` : '/stores'}>
          <img src={STAMP_CUPS[4].on} alt="" style={{ height: 62, width: 'fit-content' }} /><span><b>Pickup</b>{outlet ? `${outlet.name}, ${closedText(hoursOf(outlet), now)?.toLowerCase() ?? waitMinutes(outlet.lead_minutes, queue) + ' min'}` : 'Choose your store'}</span>
        </Link>
        {m ? <SheetButton className="tile" title="My member code" label={<InStore text="Show my code" />}><MemberCode m={m} /></SheetButton>
          : <Link className="tile" href="/join"><InStore text="Join at the counter" /></Link>}
      </div>

      <div className="homeb">
        {usual && (
          <section><h2 className="sec">Order again</h2>
            <div className="again">
              <Photo src={products.find((p) => p.id === usual.items[0].productId)?.image_path} />
              <span><b>{orderNames(usual.items)}</b><small>{usual.items[0].options.map((o) => o.choice).filter((c) => !c.startsWith('Regular')).join(', ')}</small></span>
              <AgainButton orderRef={usual.ref} className="btn ln sl">Order</AgainButton>
            </div>
          </section>
        )}
        {banners.length > 0 && (
          <section className="promos" aria-label="Promotions">
            {banners.map((b) => {
              const p = promoRows.find((x) => x.id === b.id)!, starts = startsText(b.from, today), only = b.outlet && outlets.find((o) => o.id === b.outlet)?.name
              const cats = [...new Set(menu.filter((x) => b.productIds.includes(x.id)).map((x) => x.category))], one = cats.length === 1 ? cats[0] : null
              return (
                <SheetButton key={b.id} className="" title={b.title} name={`${b.title}. ${periodText(b.from, b.to)}`} label={<img src={b.image} width={1170} height={658} alt="" loading="lazy" />}
                  picture={<div className="pimg wide"><img src={b.image} width={1170} height={658} alt="" /></div>}
                  foot={<Link className="btn" href={outlet ? `/menu/${outlet.id}${one ? `?cat=${encodeURIComponent(one)}` : ''}` : '/stores'}>{one ? `See the ${one}` : 'See the menu'}</Link>}>
                  <h2 className="pn">{b.title}</h2>
                  <p><b>{periodText(b.from, b.to)}</b></p>
                  {starts && <p className="tag">{starts}</p>}
                  {only && <p>Only at {only}.</p>}
                  <p className="how">{howText(p)} One offer per order.</p>
                  {minis(b.productIds).length > 0 && <><h3 className="sec">In this offer</h3>{row(b.productIds)}</>}
                </SheetButton>
              )
            })}
          </section>
        )}
        <Link className="stc" href="/card">
          {goal === STAMP_CUPS.length && <CardFront />}
          <span className="row sp"><span>
            <b>{!m ? (goal === 10 ? 'Ten cups, the eleventh is on us' : `${goal} cups, the next one is on us`) : free ? (free === 1 ? 'A free drink is ready' : `${free} free drinks are ready`) : `${stamps} of ${goal} stamps`}</b>
            <small>{!m ? 'Join to get your card' : free ? 'Show your code at the counter' : `${rest} more to a free drink`}</small>
          </span><Icon n="next" /></span>
        </Link>
        {minis(NEW_IDS).length > 0 && <section><h2 className="sec">New this season</h2>{row(NEW_IDS)}</section>}
        {pair.length === 2 && (
          <section><h2 className="sec">One cup, one plate</h2>
            <div className="pair">
              <Link href={pair[0].href}><Photo src={pair[0].img} />{pair[0].name}</Link><i><Icon n="plus" /></i><Link href={pair[1].href}><Photo src={pair[1].img} />{pair[1].name}</Link>
              {both.length === 2 ? <AddPair items={both.filter((x) => !!x)} ctx={{ outlet: outlet!.id, member: page!.member, pts: page!.pts }} /> : !outlet && <Link className="btn" href="/stores">Choose your store</Link>}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

const InStore = ({ text }: { text: string }) => <><img src={STAMP_CUPS[1].on} alt="" style={{ height: 40, width: 'fit-content' }} /><span><b>In store</b>{text}</span></>
