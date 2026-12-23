'use client'
import { useEffect, useRef, useState } from 'react'
import { longDayId, monthId, shortDayId } from '@/lib/dates'
import { rp } from '@/lib/money'
import { chartScale, numId, shortRp } from '@/lib/office-text'

type Bar = { day: string; orders: number; revenue: number }
const H = 240, LEFT = 62, BOTTOM = 26, TOP = 22

/** Sales per day or per month: one series, so one colour and no legend. The page has the same numbers as a table. */
export function SalesChart({ bars, months, today }: { bars: Bar[]; months: boolean; today: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(960), [at, setAt] = useState<number | null>(null)
  useEffect(() => {
    const o = new ResizeObserver(() => { const w = box.current!.clientWidth; if (w > 2 * LEFT) setW(w) }) // 0 before the styles are there
    o.observe(box.current!)
    return () => o.disconnect()
  }, [])
  const max = Math.max(0, ...bars.map((b) => b.revenue)), { step, top } = chartScale(max), high = max ? bars.findIndex((b) => b.revenue === max) : -1
  const slot = (W - LEFT) / bars.length, w = Math.min(24, Math.max(2, slot - 2)), every = Math.ceil(bars.length / Math.max(2, Math.floor((W - LEFT) / 74)))
  const x = (i: number) => LEFT + slot * (i + 0.5), y = (v: number) => H - BOTTOM - (v / top) * (H - BOTTOM - TOP), inside = (v: number, half: number) => Math.min(W - half, Math.max(half, v))
  const name = (b: Bar) => (months ? monthId(b.day) : longDayId(b.day)), short = (b: Bar) => (months ? monthId(b.day).replace(/(\S{3})\S*/, '$1') : shortDayId(b.day))
  const b = at === null ? undefined : bars[at]
  return (
    <div className="chart" ref={box} onPointerLeave={() => setAt(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={months ? 'Penjualan per bulan' : 'Penjualan per hari'}>
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => <g key={i} aria-hidden="true"><line x1={LEFT} x2={W} y1={y(i * step)} y2={y(i * step)} /><text x={LEFT - 10} y={y(i * step) + 4} textAnchor="end">{i ? shortRp(i * step).slice(2).replace('.000', ' rb') : 0}</text></g>)}
        {bars.map((d, i) => {
          const h = H - BOTTOM - y(d.revenue), r = Math.min(4, w / 2, h)
          return (
            <g key={d.day} role="img" tabIndex={0} aria-label={`${name(d)}: ${rp(d.revenue)}, ${d.orders} pesanan`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
              <rect x={LEFT + slot * i} y={TOP} width={slot} height={H - BOTTOM - TOP} fill="transparent" />
              {h > 0 && <path className="b" d={`M${x(i) - w / 2} ${H - BOTTOM}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${H - BOTTOM}z`} />}
              {i === high && <text className="hi" x={inside(x(i), 40)} y={y(d.revenue) - 7} textAnchor="middle">{shortRp(d.revenue)}</text>}
              {i % every === 0 && <text x={inside(x(i), months ? 28 : 20)} y={H - 6} textAnchor="middle">{short(d)}</text>}
            </g>
          )
        })}
      </svg>
      {b && <div className="tip" aria-hidden="true" style={{ left: inside(x(at!), 105), top: y(b.revenue) - (at === high ? 26 : 10) }}><b>{rp(b.revenue)}</b>{name(b)}<br />{numId(b.orders)} pesanan{b.day === today && ' sampai sekarang'}</div>}
    </div>
  )
}
