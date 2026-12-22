import Link from 'next/link'

export default function NotFound() {
  return <main className="login"><div className="box"><h1>Halaman tidak ditemukan</h1><p>Alamatnya salah, atau halaman ini bukan untuk akun Anda.</p><Link className="btn" href="/staff">Ke halaman utama</Link></div></main>
}
