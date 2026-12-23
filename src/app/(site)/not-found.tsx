import Link from 'next/link'
import { Top } from '@/components/site/ui'

export default function NotFound() {
  return <><Top title="Page not found" back="/home" /><div className="pad"><div className="empty"><p className="ttl">We cannot find that page</p><p className="mut">The link may be old, or it belongs to another account.</p><Link className="btn" href="/home">Go to the start</Link></div></div></>
}
