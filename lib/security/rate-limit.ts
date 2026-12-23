import 'server-only'

import { createHmac } from 'node:crypto'

import { headers } from 'next/headers'

import { connectDb, isDbConfigured } from '@/lib/db/mongo'
import { RateLimit } from '@/lib/db/models'

/*
 * Fixed-window rate limiting for the public forms and the admin login.
 *
 * Counters live in MongoDB (shared by every server instance; a TTL index
 * removes them when the window ends). Without a database (local development,
 * tests) they live in this process's memory. Visitor addresses are never
 * stored: the key is an HMAC of the address.
 *
 * A database error lets the request through: a hiccup must not stop a patient
 * from booking. Login has its own per-account lockout as a second line.
 */

export type Limit = { limit: number; windowSeconds: number }

export const LIMITS = {
  /** appointment requests from one address */
  appointment: { limit: 5, windowSeconds: 60 * 60 },
  /** contact messages from one address */
  message: { limit: 5, windowSeconds: 60 * 60 },
  /** failed sign-ins from one address, across all accounts (successful ones are not counted) */
  login: { limit: 10, windowSeconds: 15 * 60 },
} satisfies Record<string, Limit>

export type LimitName = keyof typeof LIMITS

/** The visitor's address as reported by the hosting proxy (Vercel sets x-forwarded-for). */
export async function clientAddress(): Promise<string> {
  const h = await headers()
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || h.get('x-real-ip')?.trim() || 'unknown'
}

const hashed = (value: string) =>
  createHmac('sha256', process.env.SESSION_SECRET || 'igch-rate-limit')
    .update(value)
    .digest('base64url')
    .slice(0, 22)

const memory = new Map<string, { count: number; expiresAt: number }>()

function countInMemory(key: string, expiresAt: number, increment: number) {
  const now = Date.now()
  if (memory.size > 5000) for (const [k, v] of memory) if (v.expiresAt <= now) memory.delete(k)
  const entry = memory.get(key)
  const next = (entry && entry.expiresAt > now ? entry.count : 0) + increment
  if (increment) memory.set(key, { count: next, expiresAt })
  return next
}

/**
 * Counts one attempt for `name` from the current visitor (or `subject`, e.g.
 * an email) and says whether it is within the limit. With `check: true` it
 * only looks: the attempt is counted later (e.g. only when a sign-in fails).
 */
export async function rateLimit(
  name: LimitName,
  { subject, check = false }: { subject?: string; check?: boolean } = {},
): Promise<{ ok: boolean; retryAfterSeconds: number }> {
  const { limit, windowSeconds } = LIMITS[name]
  const windowMs = windowSeconds * 1000
  const windowStart = Math.floor(Date.now() / windowMs) * windowMs
  const expiresAt = windowStart + windowMs
  const key = `${name}:${hashed(subject ?? (await clientAddress()))}:${windowStart}`
  const retryAfterSeconds = Math.ceil((expiresAt - Date.now()) / 1000)
  const increment = check ? 0 : 1

  let count: number
  if (!isDbConfigured()) count = countInMemory(key, expiresAt, increment)
  else {
    try {
      await connectDb()
      const row = check
        ? await RateLimit.findOne({ key }).lean()
        : await RateLimit.findOneAndUpdate(
            { key },
            { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(expiresAt) } },
            { upsert: true, returnDocument: 'after' },
          ).lean()
      count = row?.count ?? increment
    } catch (error) {
      console.error('[rate-limit] counter unavailable, allowing request', error)
      return { ok: true, retryAfterSeconds: 0 }
    }
  }
  // a check passes while there is room for one more attempt
  return { ok: check ? count < limit : count <= limit, retryAfterSeconds }
}
