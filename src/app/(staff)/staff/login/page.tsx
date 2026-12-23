import { LoginForm } from '@/components/office/LoginForm'
import { fileMode } from '@/lib/file-data'
import { staffLoginAction } from './actions'

export const metadata = { title: 'Masuk staf · E+E' }

export default function StaffLoginPage() {
  if (fileMode) return <main className="login"><div className="box"><h1>Masuk staf</h1><p>Halaman ini baru bisa dipakai setelah database tersambung.</p></div></main>
  return <LoginForm title="Masuk staf" hint="Untuk kasir dan barista. Akun dibuat oleh manajemen." action={staffLoginAction} />
}
