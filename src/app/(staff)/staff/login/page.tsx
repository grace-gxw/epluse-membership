import { fileMode } from '@/lib/file-data'
import { StaffLoginForm } from './login-form'

export default function StaffLoginPage() {
  if (fileMode) return <main><h1>Staff sign in</h1><p>Staff sign-in needs the database.</p></main>
  return <StaffLoginForm />
}
