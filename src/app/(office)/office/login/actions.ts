'use server'
import { signInStaff, signOutStaff } from '@/lib/staff-login'

export async function officeLoginAction(_: { error?: string }, form: FormData) { return signInStaff(form, 'admin') }
export async function officeSignOut() { await signOutStaff('/office/login') }
