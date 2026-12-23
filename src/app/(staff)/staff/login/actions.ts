'use server'
import { signInStaff, signOutStaff } from '@/lib/staff-login'

export async function staffLoginAction(_: { error?: string }, form: FormData) { return signInStaff(form, 'staff') }
export async function staffSignOut() { await signOutStaff('/staff/login') }
