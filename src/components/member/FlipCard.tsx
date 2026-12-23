'use client'
import { useState } from 'react'
import { CardCups, CardFront } from './StampCard'

/** The member's own card: the stamps first, and a tap turns it over to the front. */
export function FlipCard({ stamps, goal }: { stamps: number; goal: number }) {
  const [front, setFront] = useState(false)
  return (
    <>
      <button type="button" className={'sc-flip' + (front ? ' on' : '')} aria-label={`Your card, ${stamps} of ${goal} stamps. Turn it over`} onClick={() => setFront(!front)}><CardCups stamps={stamps} /><CardFront /></button>
      <p className="sc-hint">Tap the card to turn it over</p>
    </>
  )
}
