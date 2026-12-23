import { siteUrl } from '@/lib/hosts'

/** On a phone it opens the app; on a laptop it leads to the QR code. The styles show one of the two. */
export function AppButton({ laptop }: { laptop: string }) {
  return <><a className="btn desk" href="#app">{laptop}</a><OpenApp /></>
}
export const OpenApp = () => <a className="btn phone" href={siteUrl('app')}>Open the app</a>
