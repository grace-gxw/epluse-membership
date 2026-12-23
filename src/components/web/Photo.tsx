import Image from 'next/image'

type Props = { photo: { src: string; w: number; h: number; alt: string }; /** How wide it is shown, so a phone gets a small file. */ sizes: string; /** Seen without scrolling. */ first?: boolean; /** Printed artwork: never compressed again. */ asIs?: boolean; className?: string }

/** A photo in the right size for the screen, loaded when it comes near. Uploaded photos live at another address and are shown as they are. */
export function Photo({ photo: p, sizes, first, asIs, className }: Props) {
  return <Image src={p.src} width={p.w} height={p.h} alt={p.alt} sizes={sizes} className={className} unoptimized={asIs || !p.src.startsWith('/')} loading={first ? 'eager' : 'lazy'} />
}
