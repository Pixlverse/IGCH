/*
 * Points image paths stored in MongoDB at the WebP versions of the site's
 * images (public/images/*.webp), keeping every other edit made in the admin.
 * Run once after deploying the WebP images, instead of `pnpm seed --reset`.
 *
 *   pnpm images:webp           list what would change (nothing is written)
 *   pnpm images:webp --apply   write the changes
 *
 * Only "/images/….png|jpg|jpeg" paths whose .webp exists are changed. The
 * social-share image (`ogImage`) is left as is: link previews in some apps
 * do not show WebP. Uploaded images (in storage, not /images) are untouched.
 */
import { existsSync } from 'node:fs'
import path from 'node:path'

import mongoose from 'mongoose'

import { COLLECTIONS, collectionModel, Setting, type CollectionName } from '../lib/db/models'

const apply = process.argv.includes('--apply')
const VISITOR_DATA = new Set<CollectionName>(['appointments', 'messages'])
const IMAGE = /^\/images\/.+\.(png|jpe?g)$/i

/** The WebP path for a site image, when that file exists. */
function webpFor(src: string) {
  if (!IMAGE.test(src)) return null
  const webp = src.replace(/\.(png|jpe?g)$/i, '.webp')
  return existsSync(path.join('public', webp)) ? webp : null
}

/** Copy of `value` with image paths swapped; `changes` collects "old → new". */
function swap(value: unknown, changes: string[]): unknown {
  if (typeof value === 'string') {
    const webp = webpFor(value)
    if (!webp) return value
    changes.push(`${value} → ${webp}`)
    return webp
  }
  if (Array.isArray(value)) return value.map((item) => swap(item, changes))
  if (value && typeof value === 'object' && !(value instanceof mongoose.Types.ObjectId)) {
    if (value instanceof Date) return value
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, k === 'ogImage' ? v : swap(v, changes)]),
    )
  }
  return value
}

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('Set MONGODB_URI (see .env.example)')
  await mongoose.connect(uri)
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`)
  console.log(apply ? 'Writing changes\n' : 'Dry run: nothing is written (add --apply)\n')

  let total = 0
  for (const name of Object.keys(COLLECTIONS) as CollectionName[]) {
    if (VISITOR_DATA.has(name)) continue
    const model = collectionModel(name)
    for (const doc of await model.find().lean()) {
      const changes: string[] = []
      const { _id, ...rest } = doc as Record<string, unknown>
      const next = swap(rest, changes) as Record<string, unknown>
      if (changes.length === 0) continue
      total += changes.length
      console.log(`  ${name} ${String(rest.name ?? rest.title ?? _id)}: ${changes.join(', ')}`)
      if (apply) await model.updateOne({ _id }, { $set: next })
    }
  }

  for (const setting of await Setting.find().lean()) {
    const changes: string[] = []
    const data = swap(setting.data, changes)
    if (changes.length === 0) continue
    total += changes.length
    console.log(`  settings ${setting.key}: ${changes.join(', ')}`)
    if (apply) await Setting.updateOne({ _id: setting._id }, { $set: { data } })
  }

  console.log(`\n${total} image path(s) ${apply ? 'updated' : 'to update'}`)
}

main()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : error)
    await mongoose.disconnect()
    process.exit(1)
  })
