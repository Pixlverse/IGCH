import 'server-only'

import { connectDb } from '@/lib/db/mongo'
import { AuditEntry } from '@/lib/db/models'

/*
 * Activity log: who signed in and who changed what in the admin. Entries are
 * kept for a year (TTL index in lib/db/models.ts) and listed on
 * /admin/activity for administrators. Patient details are never written here,
 * only the reference of a request.
 */

export type AuditAction =
  | 'login'
  | 'login-failed'
  | 'logout'
  | 'create'
  | 'update'
  | 'delete'
  | 'publish'
  | 'unpublish'
  | 'settings'
  | 'user-create'
  | 'user-delete'
  | 'user-role'
  | 'password-change'
  | 'sign-out-everywhere'

export async function audit(entry: {
  user: string
  action: AuditAction
  resource?: string
  itemId?: string
  title?: string
}) {
  try {
    await connectDb()
    await AuditEntry.create({ ...entry, title: entry.title?.slice(0, 200) ?? '' })
  } catch (error) {
    // the log must never block the change itself
    console.error('[audit] entry not written', error)
  }
}
