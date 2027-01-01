/*
 * Go-live check. Run it with the production environment before launch and
 * after any change to hosting settings:
 *
 *   pnpm preflight                 (reads .env.local)
 *   vercel env pull .env.production.local && pnpm preflight --env .env.production.local
 *
 * It never changes anything. It reports:
 *   - missing or weak secrets and settings
 *   - the database: reachable, seeded, has an administrator, expiry indexes exist
 *   - photos and documents the content points to that would not load
 *   - "[To be provided]" placeholders still showing on the website
 *
 * Exit code 1 when something must be fixed before launch (✗); warnings (!) do not fail.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import mongoose from 'mongoose'

import {
  AuditEntry,
  COLLECTIONS,
  collectionModel,
  RateLimit,
  Setting,
  User,
  type CollectionName,
} from '../lib/db/models'

let failed = 0
const ok = (msg: string) => console.log(`  ✓ ${msg}`)
const warn = (msg: string) => console.log(`  ! ${msg}`)
const fail = (msg: string) => {
  failed++
  console.log(`  ✗ ${msg}`)
}

function loadEnvFile() {
  const i = process.argv.indexOf('--env')
  const file = i > 0 ? process.argv[i + 1] : undefined
  if (!file) return
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line)
    if (m?.[1] && !(m[1] in process.env)) process.env[m[1]] = m[2]!.replace(/^["']|["']$/g, '')
  }
  console.log(`Environment from ${file}`)
}

function checkEnv() {
  console.log('\nSettings')
  const env = process.env
  const secret = (name: string) => {
    const v = env[name] ?? ''
    if (!v) fail(`${name} is not set (generate with: openssl rand -hex 32)`)
    else if (v.length < 32) fail(`${name} is too short: use at least 32 characters`)
    else if (/^(changeme|secret|test|test-secret)/i.test(v))
      fail(`${name} looks like a sample value`)
    else ok(`${name} is set`)
  }
  secret('SESSION_SECRET')
  secret('REVALIDATE_SECRET')
  if (env.SESSION_SECRET && env.SESSION_SECRET === env.REVALIDATE_SECRET)
    fail('SESSION_SECRET and REVALIDATE_SECRET must be different')

  const uri = env.MONGODB_URI ?? ''
  if (!uri)
    fail('MONGODB_URI is not set: the admin and the booking/contact forms need the database')
  else if (/127\.0\.0\.1|localhost/.test(uri)) fail('MONGODB_URI points to a local database')
  else if (!/^mongodb\+srv:\/\//.test(uri) && !/[?&](tls|ssl)=true/.test(uri))
    warn(
      'MONGODB_URI does not use mongodb+srv:// or tls=true: make sure the connection is encrypted',
    )
  else ok('MONGODB_URI uses an encrypted connection')

  if (!env.CLOUDINARY_URL)
    fail(
      'CLOUDINARY_URL is not set: photo and PDF uploads in the admin will not work in production',
    )
  else if (!/^cloudinary:\/\/[^:]+:[^@]+@[\w-]+$/.test(env.CLOUDINARY_URL.trim()))
    fail('CLOUDINARY_URL is not in the form cloudinary://key:secret@cloud-name')
  else ok('CLOUDINARY_URL is set')

  const site = env.NEXT_PUBLIC_SITE_URL ?? ''
  if (!site)
    warn('NEXT_PUBLIC_SITE_URL is not set: links in search results use https://igchkochi.com')
  else if (!site.startsWith('https://')) fail('NEXT_PUBLIC_SITE_URL must start with https://')
  else ok(`NEXT_PUBLIC_SITE_URL is ${site}`)

  if (!env.GOOGLE_PLACES_API_KEY || !env.GOOGLE_PLACE_ID)
    warn(
      'GOOGLE_PLACES_API_KEY / GOOGLE_PLACE_ID not set: the Google reviews section on the homepage stays hidden',
    )
  else ok('Google reviews are configured')

  if (env.ADMIN_PASSWORD)
    warn(
      'ADMIN_PASSWORD is still in the environment: remove it once the first administrator exists',
    )
}

/** Every `src` / `url` / `link` in a record that points at this site's files. */
function localFiles(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    if (/^\/(images|uploads|docs|files)\//.test(value)) out.push(value.split(/[?#]/)[0]!)
  } else if (Array.isArray(value)) value.forEach((v) => localFiles(v, out))
  else if (value && typeof value === 'object')
    Object.values(value as Record<string, unknown>).forEach((v) => localFiles(v, out))
  return out
}

const PLACEHOLDER = /\[(To be provided|Insert|TBC|Name|Year|Headline)[^\]]*\]|\[[A-Z][^\]]{2,60}\]/

function placeholders(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    const m = PLACEHOLDER.exec(value.replace(/\[[^\]]+\]\([^)]+\)/g, ''))
    if (m) out.push(m[0])
  } else if (Array.isArray(value)) value.forEach((v) => placeholders(v, out))
  else if (value && typeof value === 'object')
    Object.values(value as Record<string, unknown>).forEach((v) => placeholders(v, out))
  return out
}

async function checkDatabase() {
  const uri = process.env.MONGODB_URI
  if (!uri) return
  console.log('\nDatabase')
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
  } catch (error) {
    fail(`cannot connect: ${error instanceof Error ? error.message : error}`)
    return
  }
  ok(`connected to ${mongoose.connection.host}/${mongoose.connection.name}`)

  const missing: string[] = []
  const pending: string[] = []
  for (const name of Object.keys(COLLECTIONS) as CollectionName[]) {
    const rows = await collectionModel(name)
      .find({ published: { $ne: false } })
      .lean()
    if (name === 'appointments' || name === 'messages') {
      ok(`${name}: ${rows.length} stored`)
      continue
    }
    if (rows.length === 0 && !['careers'].includes(name))
      fail(`${name}: empty — run \`pnpm seed\` against this database`)
    else ok(`${name}: ${rows.length} on the website`)
    for (const row of rows) {
      const title = String(
        (row as Record<string, unknown>).name ?? (row as Record<string, unknown>).title ?? '',
      )
      for (const file of localFiles(row))
        if (!existsSync(join(process.cwd(), 'public', file)))
          missing.push(`${name}: ${title} → ${file}`)
      const found = placeholders(row)
      if (found.length)
        pending.push(`${name}: ${title.slice(0, 50)} — ${[...new Set(found)].join(', ')}`)
    }
  }
  if (!(await Setting.exists({ key: 'site' }))) fail('site settings missing — run `pnpm seed`')
  else ok('site settings stored')

  const admins = await User.countDocuments({ role: { $ne: 'editor' } })
  if (admins === 0)
    fail('no administrator — run `pnpm admin:user` with ADMIN_EMAIL and ADMIN_PASSWORD')
  else ok(`${admins} administrator(s), ${await User.countDocuments({ role: 'editor' })} editor(s)`)

  for (const [label, model] of [
    ['rate-limit counters', RateLimit],
    ['activity log', AuditEntry],
  ] as const) {
    const indexes = await model.collection.indexes().catch(() => [])
    if (indexes.some((i) => typeof i.expireAfterSeconds === 'number'))
      ok(`${label}: expiry index exists`)
    else warn(`${label}: expiry index not created yet — run \`pnpm seed\` (safe, adds no content)`)
  }

  console.log('\nFiles the content points to')
  if (missing.length === 0) ok('every photo and document exists')
  else missing.forEach((m) => fail(`missing file: ${m}`))

  console.log('\nPlaceholders still on the website (details awaited from the hospital)')
  if (pending.length === 0) ok('none in the database')
  else pending.forEach((p) => warn(p))
  await mongoose.disconnect()
}

function checkPageCopy() {
  console.log('\nPage text in content/*.json (edited by developers)')
  const dir = join(process.cwd(), 'content')
  let count = 0
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json')) continue
    const found = placeholders(JSON.parse(readFileSync(join(dir, file), 'utf8')))
    if (found.length) {
      count += found.length
      warn(`${file}: ${found.length} placeholder(s), e.g. ${found[0]}`)
    }
  }
  if (count === 0) ok('no placeholders')
}

async function main() {
  loadEnvFile()
  checkEnv()
  await checkDatabase()
  checkPageCopy()
  console.log(failed ? `\n${failed} problem(s) to fix before going live.` : '\nReady to go live.')
  process.exit(failed ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
