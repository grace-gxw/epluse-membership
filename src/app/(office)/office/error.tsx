'use client'
import Link from 'next/link'

/** The server or the database did not answer. Nothing was changed, so trying again is safe. */
export default function OfficeError({ retry }: { error: unknown; retry: () => void }) {
  return <main className="login"><div className="box"><h1>Halaman ini belum bisa dibuka</h1><p>Ada gangguan di server atau di koneksi. Data Anda tidak berubah.</p><button className="btn" onClick={() => retry()}>Coba lagi</button> <Link className="btn ln" href="/office">Ke halaman utama</Link></div></main>
}
