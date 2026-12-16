import { LoaderEffects } from './LoaderEffects'

const SKIP_NOW = "if(sessionStorage.getItem('ee_intro')||matchMedia('(prefers-reduced-motion: reduce)').matches){document.getElementById('ld').className='ld-q x'}"

/** Server-rendered so first paint is covered; the inline script hides it at once for return visits and reduced motion. */
export function Loader() {
  return (
    <>
      <div id="ld" className="ld-o" suppressHydrationWarning>
        <div className="oi">
          <div className="oi-st">
            <svg className="oi-tr" viewBox="-160 -160 320 320"><circle r="112" /><circle r="84" /><circle r="56" /></svg>
            <i className="oi-d" /><i className="oi-d" /><i className="oi-d" />
            <span className="oi-lw"><i className="lw " aria-hidden="true" /></span>
          </div>
          <div className="oi-wm"><span>E+E</span><em>Coffee &amp; Kitchen</em></div>
          <button className="oi-sk" type="button">Skip</button>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKIP_NOW }} />
      <LoaderEffects />
    </>
  )
}
