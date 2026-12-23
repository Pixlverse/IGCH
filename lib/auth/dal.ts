import 'server-only'

import { isValidObjectId } from 'mongoose'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { connectDb } from '@/lib/db/mongo'
import { User } from '@/lib/db/models'

import {
  SESSION_COOKIE,
  SESSION_COOKIE_PATH,
  SESSION_TTL_SECONDS,
  signSession,
  verifySession,
} from './token'

/*
 * Data Access Layer for admin auth: the only place that reads the session.
 * Pages and server actions call requireUser() / requireAdmin(); proxy.ts only
 * does an optimistic redirect for signed-out visitors.
 */

export type Role = 'admin' | 'editor'
export type AdminUser = { id: string; email: string; name: string; role: Role }

export const LOGIN_PATH = '/admin/login'

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  // the admin is never reached from another site with a session attached
  sameSite: 'strict' as const,
  path: SESSION_COOKIE_PATH,
})

export async function startSession(userId: string, version: number) {
  const store = await cookies()
  store.set(SESSION_COOKIE, await signSession({ userId, version }), {
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS,
  })
}

export async function endSession() {
  const store = await cookies()
  // one write per cookie name: a second set() would replace this one. Cookies
  // issued before the /admin path existed carry no session version and are
  // rejected by verifySession, so they need no clearing.
  store.set(SESSION_COOKIE, '', { ...cookieOptions(), maxAge: 0 })
}

/** The signed-in user, or null. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<AdminUser | null> => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!session || !isValidObjectId(session.userId)) return null
  await connectDb()
  const user = await User.findById(session.userId)
    .lean()
    .catch(() => null)
  // a password change or "sign out everywhere" bumps the version
  if (!user || (user.sessionVersion ?? 0) !== session.version) return null
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role === 'editor' ? 'editor' : 'admin',
  }
})

/** The signed-in user; otherwise redirects to the login page. */
export async function requireUser(): Promise<AdminUser> {
  const user = await getCurrentUser()
  if (!user) redirect(LOGIN_PATH)
  return user
}

/** A signed-in administrator; editors are sent back to the dashboard. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await requireUser()
  if (user.role !== 'admin') redirect('/admin?denied=1')
  return user
}
