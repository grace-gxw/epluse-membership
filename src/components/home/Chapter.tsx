/** The small numbered heading above a section: "§ 05 — More reasons to come back +". */
export function Chapter({ n, title }: { n: string; title: string }) {
  return <div className="g-ch x-ch m-up"><span className="x-sec">§ {n}</span><i /><span>{title}</span><span className="x-reg" aria-hidden="true">+</span></div>
}
