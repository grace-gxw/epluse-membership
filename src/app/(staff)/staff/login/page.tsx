import { fileMode } from '@/lib/file-data'
import { StaffLoginForm } from './login-form'

export const metadata = { title: 'Masuk staf · E+E' }

export default function StaffLoginPage() {
  if (fileMode) return <main className="login"><div className="box"><h1>Masuk staf</h1><p>Masuk staf baru bisa setelah database tersambung.</p></div></main>
  return <StaffLoginForm />
}
