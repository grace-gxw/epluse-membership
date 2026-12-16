import { ORBIT_TEXT } from '@/content/home'

/** Three rings around the Luwak; the text runs on a circle. Motion is CSS and stops under reduced motion. */
export function Orbit({ name }: { name: string }) {
  const pid = `orbp${name}`
  return (
    <div className={`orb ${name}`} aria-hidden="true">
      <svg className="orb-txt" viewBox="0 0 200 200">
        <defs><path id={pid} d="M100,100 m-92,0 a92,92 0 1,1 184,0 a92,92 0 1,1 -184,0" /></defs>
        <text><textPath href={`#${pid}`} textLength="575">{ORBIT_TEXT.repeat(2)}</textPath></text>
      </svg>
      <span className="orb-r orb-r1"><b /></span><span className="orb-r orb-r2"><b /></span><span className="orb-r orb-r3"><b /></span>
      <span className="orb-c"><i className="lw " aria-hidden="true" /></span>
    </div>
  )
}
