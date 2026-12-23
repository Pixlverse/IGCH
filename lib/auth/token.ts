import { jwtVerify, SignJWT } from 'jose'

/*
 * Signed session token (HS256). Kept free of next/headers so proxy.ts can
 * verify it too. The token carries the user id and the user's session
 * version; every admin request re-checks both against the database
 * (lib/auth/dal.ts), so a password change or "sign out everywhere" ends
 * every older session.
 */

export const SESSION_COOKIE = 'igch_admin'
/** A working day: staff sign in again each morning. */
export const SESSION_TTL_SECONDS = 60 * 60 * 12
/** Only the admin needs the cookie; the public site never receives it. */
export const SESSION_COOKIE_PATH = '/admin'

export type Session = { userId: string; version: number }

function key() {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32)
    throw new Error('SESSION_SECRET must be set to at least 32 characters (openssl rand -hex 32)')
  return new TextEncoder().encode(secret)
}

export async function signSession({ userId, version }: Session): Promise<string> {
  return new SignJWT({ sub: userId, v: version })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key())
}

/** The session in a valid, unexpired token; otherwise null. */
export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] })
    // tokens from before session versions existed are no longer accepted
    if (typeof payload.sub !== 'string' || typeof payload.v !== 'number') return null
    return { userId: payload.sub, version: payload.v }
  } catch {
    return null
  }
}
