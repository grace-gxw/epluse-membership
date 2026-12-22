import Link from 'next/link'

export default function NotFound() {
  return <div className="wrap pgx acc"><h1 className="sf">We cannot find that page</h1><div className="ac-empty"><p>The link may be old, or it belongs to another account.</p><Link className="btn" href="/">Go to the start <span className="ar">→</span></Link></div></div>
}
