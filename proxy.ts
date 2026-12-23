import { NextResponse, type NextRequest } from 'next/server'

import { SESSION_COOKIE, verifySession } from '@/lib/auth/token'

/*
 * Optimistic admin guard: visitors without a validly signed session cookie
 * are sent to the login page before any admin page renders. The real check
 * (the user still exists, the session was not revoked, the role allows it)
 * happens in lib/auth/dal.ts on every admin page and server action.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  // the login page itself decides whether the visitor is really signed in:
  // a signed but revoked cookie must still be able to reach it
  if (pathname === '/admin/login') return NextResponse.next()
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value)
  if (!session) {
    const login = new URL('/admin/login', request.url)
    if (pathname !== '/admin') login.searchParams.set('next', pathname)
    return NextResponse.redirect(login)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/admin', '/admin/:path*'] }
