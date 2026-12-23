import type { WebData } from '@/lib/web-data'
import { InlineScript } from './InlineScript'

// Without this script every category is open. With it a phone starts with the first one, and an offer opens the category it leads to.
const FOLD = `{const m=matchMedia('(max-width:899px)'),f=()=>document.querySelectorAll('.board details').forEach((d,i)=>{d.open=!m.matches||!i;d.firstElementChild.tabIndex=m.matches?0:-1})
f();m.addEventListener('change',f)
addEventListener('click',(e)=>{const a=e.target.closest('a[href^="#menu-"]');if(a)document.querySelector(a.hash).closest('details').open=true})}`

export function Menu({ menu, varies }: Pick<WebData, 'menu' | 'varies'>) {
  return (
    <section className="menu" id="menu"><div className="w">
      <div className="head"><h2>The whole menu</h2><p>Prices in thousands of rupiah.{varies && ' Two prices: it depends on the outlet.'}</p></div>
      <div className="board">
        {menu.map((g) => (
          <details key={g.id} open suppressHydrationWarning>
            <summary suppressHydrationWarning><h3>{g.name}</h3></summary>
            <span className="jump" id={`menu-${g.id}`} />
            <ul>{g.items.map((i) => <li key={i.id}><span>{i.name}</span>{i.price && <b>{i.price}</b>}</li>)}</ul>
          </details>
        ))}
      </div>
      <InlineScript html={FOLD} />
    </div></section>
  )
}
