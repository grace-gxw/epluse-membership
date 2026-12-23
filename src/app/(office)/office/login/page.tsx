import { LoginForm } from '@/components/office/LoginForm'
import { fileMode } from '@/lib/file-data'
import { officeLoginAction } from './actions'

export const metadata = { title: 'Masuk manajemen · E+E' }

export default function OfficeLoginPage() {
  if (fileMode) return <main className="login"><div className="box"><h1>Masuk manajemen</h1><p>Halaman ini baru bisa dipakai setelah database tersambung.</p></div></main>
  return <LoginForm title="Masuk manajemen" hint="Untuk pemilik dan manajer. Akun staf dan akun member tidak bisa masuk di sini." action={officeLoginAction} />
}
