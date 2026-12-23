'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './ui'

type Props = { title: string; onClose: () => void; children: React.ReactNode; foot?: React.ReactNode
  /** Quantity and button side by side. */
  footRow?: boolean
  /** A picture that fills the top; the title then stands inside the children. */
  picture?: React.ReactNode }

/** A panel over the page, up from the bottom. It is a real <dialog>, so the browser keeps the focus inside and closes it on Escape or Android's back button. */
export function Sheet({ title, onClose, children, foot, footRow, picture }: Props) {
  const box = useModal()
  const shut = <button type="button" className={'ic' + (picture ? ' shut' : '')} onClick={onClose} aria-label="Close"><Icon n="close" /></button>
  return (
    <dialog ref={box} className="sh" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {picture ? shut : <div className="hd"><h2>{title}</h2>{shut}</div>}
      <div className={'bdy' + (picture ? ' full' : '')}>{picture}{picture ? <div className="in">{children}</div> : children}</div>
      {foot && <div className={'ft' + (footRow ? ' row' : '')}>{foot}</div>}
    </dialog>
  )
}

/** A short question in the middle of the screen. */
export function Ask({ title, text, yes, no, onYes, onNo, busy }: { title: string; text: string; yes: string; no: string; onYes: () => void; onNo: () => void; busy?: boolean }) {
  const box = useModal()
  return (
    <dialog ref={box} className="ask" aria-label={title} onClose={onNo}>
      <h2>{title}</h2><p className="mut">{text}</p>
      <div className="stack"><button type="button" className="btn" disabled={busy} onClick={onYes}>{yes}</button><button type="button" className="btn ln" disabled={busy} onClick={onNo}>{no}</button></div>
    </dialog>
  )
}

/** Opens the dialog when it appears, and gives the focus back to what opened it when it goes. */
function useModal() {
  const box = useRef<HTMLDialogElement>(null), from = useRef<Element | null>(null)
  useEffect(() => {
    from.current ??= document.activeElement
    if (box.current && !box.current.open) box.current.showModal()
    return () => { if (from.current instanceof HTMLElement) from.current.focus({ preventScroll: true }) }
  }, [])
  return box
}

/** A button and the panel it opens. The panel's content may come from the server. */
export function SheetButton({ className, title, label, name, children, foot, picture }: { className: string; title: string; label: React.ReactNode; name?: string } & Pick<Props, 'children' | 'foot' | 'picture'>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} aria-label={name} aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
      {open && <Sheet title={title} onClose={() => setOpen(false)} foot={foot} picture={picture}>{children}</Sheet>}
    </>
  )
}

/** Two lists behind two words. */
export function Tabs({ names, panels, start = 0 }: { names: string[]; panels: React.ReactNode[]; start?: number }) {
  const [on, setOn] = useState(start)
  return (
    <>
      <div className="tabs2">{names.map((n, i) => <button key={n} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{n}</button>)}</div>
      {panels[on]}
    </>
  )
}
