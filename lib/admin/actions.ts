'use server'

import { isValidObjectId } from 'mongoose'
import { updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import {
  endSession,
  getCurrentUser,
  LOGIN_PATH,
  requireAdmin,
  requireUser,
  startSession,
} from '@/lib/auth/dal'
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from '@/lib/auth/password'
import { tagFor } from '@/lib/content/tags'
import { collectionModel, Setting, User } from '@/lib/db/models'
import { connectDb } from '@/lib/db/mongo'
import { rateLimit } from '@/lib/security/rate-limit'

import { audit } from './audit'
import { pageOf } from './data'
import { parseForm } from './form-data'
import { getResource } from './resources'
import { settingsFromForm } from './settings'
import { UploadError, uploadDocument, uploadImage } from './storage'

/*
 * Every action authorises itself (requireUser) — server actions are public
 * HTTP endpoints, so the page being protected is not enough.
 */

export type FormState = {
  ok?: boolean
  message?: string
  errors?: Record<string, string>
  /** submitted values, so the form keeps them when validation fails */
  values?: Record<string, string | string[]>
}

const rawValues = (fd: FormData) => {
  const values: Record<string, string | string[]> = {}
  for (const key of new Set(fd.keys())) {
    if (key.startsWith('$')) continue
    const all = fd.getAll(key).filter((v): v is string => typeof v === 'string')
    values[key] = all.length > 1 ? all : (all[0] ?? '')
  }
  return values
}

const fieldErrors = (error: z.ZodError) =>
  Object.fromEntries(error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]))

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000

/** Patient requests are logged by reference only, never by the patient's name. */
const PRIVATE_RESOURCES = new Set(['appointments', 'messages'])
const auditTitle = (resourceKey: string, row: Record<string, unknown> | null, titleField: string) =>
  String((PRIVATE_RESOURCES.has(resourceKey) ? row?.reference : row?.[titleField]) ?? '')

// ---------- auth ----------

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})

const MAX_FAILED_LOGINS = 5
const LOCK_MINUTES = 15
// verified against when the email is unknown, so timing does not reveal accounts
const DUMMY_HASH =
  'scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=='

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = LoginSchema.safeParse({ email: fd.get('email'), password: fd.get('password') })
  const values = { email: String(fd.get('email') ?? '').slice(0, 200) }
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values }

  // one address trying many accounts (the per-account lockout below cannot see that)
  if (!(await rateLimit('login', { check: true })).ok)
    return { message: 'Too many sign-in attempts. Please wait 15 minutes and try again.', values }

  await connectDb()
  const user = await User.findOne({ email: parsed.data.email })
  if (user?.lockedUntil && user.lockedUntil > new Date())
    return { message: `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`, values }

  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) {
    if (user) {
      user.failedLogins = (user.failedLogins ?? 0) + 1
      if (user.failedLogins >= MAX_FAILED_LOGINS) {
        user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000)
        user.failedLogins = 0
      }
      await user.save()
    }
    await rateLimit('login')
    await audit({ user: parsed.data.email, action: 'login-failed' })
    return { message: 'Email or password is incorrect.', values }
  }

  user.failedLogins = 0
  user.lockedUntil = undefined
  user.lastLoginAt = new Date()
  await user.save()
  await startSession(String(user._id), user.sessionVersion ?? 0)
  await audit({ user: user.email, action: 'login' })

  const next = String(fd.get('next') ?? '')
  redirect(next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin')
}

export async function logout() {
  const me = await getCurrentUser()
  await endSession()
  if (me) await audit({ user: me.email, action: 'logout' })
  redirect(LOGIN_PATH)
}

/** Ends every session of the signed-in user, on all devices (e.g. a lost phone). */
export async function signOutEverywhere() {
  const me = await requireUser()
  await connectDb()
  await User.updateOne({ _id: me.id }, { $inc: { sessionVersion: 1 } })
  await endSession()
  await audit({ user: me.email, action: 'sign-out-everywhere' })
  redirect(LOGIN_PATH)
}

// ---------- content lists ----------

export async function saveItem(
  resourceKey: string,
  id: string | null,
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const me = await requireUser()
  const resource = getResource(resourceKey)
  if (!resource) return { message: 'Unknown section.' }
  if (id !== null && !isValidObjectId(id)) return { message: 'This item no longer exists.' }

  const values = rawValues(fd)
  const { data, uploads } = parseForm(resource.fields, fd)
  const parsed = resource.schema.safeParse(data)
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values }

  await connectDb()
  const model = collectionModel(resource.key)
  const existing = id
    ? await model
        .findById(id)
        .lean()
        .catch(() => null)
    : null
  if (id && !existing) return { message: 'This item no longer exists.', values }

  const update: Record<string, unknown> = { ...(parsed.data as object) }
  const unset: Record<string, ''> = {}
  try {
    for (const upload of uploads.images) {
      const current = (existing as Record<string, unknown> | null)?.[upload.name] as
        Record<string, unknown> | undefined
      if (upload.file) update[upload.name] = await uploadImage(upload.file, upload.alt)
      else if (upload.remove) unset[upload.name] = ''
      else if (current) update[upload.name] = { ...current, alt: upload.alt }
    }
    for (const upload of uploads.documents) {
      if (upload.file) update[upload.name] = await uploadDocument(upload.file)
      else if (upload.remove) unset[upload.name] = ''
    }
  } catch (error) {
    if (error instanceof UploadError) return { message: error.message, values }
    console.error('[admin] upload failed', error)
    return { message: 'Upload failed. Please try again.', values }
  }
  // optional selects left empty are removed rather than stored as ''
  for (const [key, value] of Object.entries(update))
    if (value === undefined) {
      delete update[key]
      unset[key] = ''
    }

  let savedId = id ?? ''
  try {
    if (id)
      await model.updateOne(
        { _id: id },
        { $set: update, ...(Object.keys(unset).length && { $unset: unset }) },
      )
    else savedId = String((await model.create(update))._id)
  } catch (error) {
    if (isDuplicateKey(error)) {
      // the unique field that clashed (slug for pages, key for key figures)
      const field = Object.keys((error as { keyPattern?: object }).keyPattern ?? {})[0] ?? 'slug'
      const message =
        field === 'slug'
          ? 'Another item already uses this URL slug.'
          : 'Another item already uses this key.'
      return { errors: { [field]: message }, values }
    }
    throw error
  }

  updateTag(tagFor(resource.key))
  await audit({
    user: me.email,
    action: id ? 'update' : 'create',
    resource: resource.key,
    itemId: savedId,
    title: auditTitle(
      resource.key,
      { ...(existing as Record<string, unknown> | null), ...update },
      resource.titleField,
    ),
  })
  // open the list on the page that shows the saved item, highlighted
  const page = await pageOf(resource.key, savedId, resource.sort)
  redirect(`/admin/${resource.key}?saved=${savedId}${page > 1 ? `&page=${page}` : ''}`)
}

export async function deleteItem(resourceKey: string, id: string) {
  const me = await requireUser()
  const resource = getResource(resourceKey)
  if (!resource || !isValidObjectId(id)) return
  await connectDb()
  const removed = await collectionModel(resource.key).findOneAndDelete({ _id: id }).lean()
  updateTag(tagFor(resource.key))
  if (removed)
    await audit({
      user: me.email,
      action: 'delete',
      resource: resource.key,
      itemId: id,
      title: auditTitle(resource.key, removed as Record<string, unknown>, resource.titleField),
    })
  redirect(`/admin/${resource.key}?deleted=1`)
}

/** Quick show/hide from the list without opening the form. */
export async function togglePublished(resourceKey: string, id: string, published: boolean) {
  const me = await requireUser()
  const resource = getResource(resourceKey)
  if (!resource || !isValidObjectId(id)) return
  await connectDb()
  const row = await collectionModel(resource.key)
    .findOneAndUpdate({ _id: id }, { $set: { published: published === true } })
    .lean()
  updateTag(tagFor(resource.key))
  if (row)
    await audit({
      user: me.email,
      action: published ? 'publish' : 'unpublish',
      resource: resource.key,
      itemId: id,
      title: auditTitle(resource.key, row as Record<string, unknown>, resource.titleField),
    })
}

// ---------- site settings ----------

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin()
  await connectDb()
  const current = await Setting.findOne({ key: 'site' }).lean()
  const result = settingsFromForm(current?.data ?? null, fd)
  if (!result.ok) return { errors: result.errors, values: rawValues(fd) }
  await Setting.updateOne({ key: 'site' }, { $set: { data: result.data } }, { upsert: true })
  // header, footer and contact details on every page
  updateTag(tagFor('site'))
  await audit({ user: me.email, action: 'settings', resource: 'settings' })
  return { ok: true, message: 'Settings saved. The website is updated.' }
}

// ---------- users ----------

const password = () =>
  z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`).max(200)

const ROLE = z.enum(['admin', 'editor'], { message: 'Choose a role' })

const NewUserSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  role: ROLE,
  password: password(),
})

export async function createUser(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireAdmin()
  const values = {
    name: String(fd.get('name') ?? ''),
    email: String(fd.get('email') ?? ''),
    role: String(fd.get('role') ?? ''),
  }
  const parsed = NewUserSchema.safeParse({
    name: fd.get('name'),
    email: fd.get('email'),
    role: fd.get('role'),
    password: fd.get('password'),
  })
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values }
  await connectDb()
  try {
    await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      passwordHash: await hashPassword(parsed.data.password),
    })
  } catch (error) {
    if (isDuplicateKey(error))
      return { errors: { email: 'A user with this email already exists.' }, values }
    throw error
  }
  await audit({
    user: me.email,
    action: 'user-create',
    resource: 'users',
    title: `${parsed.data.email} (${parsed.data.role})`,
  })
  redirect('/admin/users?saved=1')
}

/** Administrators other than `exceptId`: there must always be at least one. */
const otherAdmins = (exceptId: string) =>
  User.countDocuments({ _id: { $ne: exceptId }, role: { $ne: 'editor' } })

export async function deleteUser(id: string) {
  const me = await requireAdmin()
  if (me.id === id || !isValidObjectId(id)) return
  await connectDb()
  const user = await User.findById(id).lean()
  if (!user) return
  // never remove the last administrator, or nobody could manage users again
  if (user.role !== 'editor' && (await otherAdmins(id)) === 0) return
  await User.deleteOne({ _id: id })
  await audit({ user: me.email, action: 'user-delete', resource: 'users', title: user.email })
  redirect('/admin/users?deleted=1')
}

export async function setUserRole(id: string, role: 'admin' | 'editor') {
  const me = await requireAdmin()
  if (me.id === id || !isValidObjectId(id) || !ROLE.safeParse(role).success) return
  await connectDb()
  const user = await User.findById(id)
  if (!user || user.role === role) return
  if (role === 'editor' && (await otherAdmins(id)) === 0) return
  user.role = role
  // a changed role takes effect at once: the user signs in again
  user.sessionVersion = (user.sessionVersion ?? 0) + 1
  await user.save()
  await audit({
    user: me.email,
    action: 'user-role',
    resource: 'users',
    title: `${user.email} → ${role}`,
  })
  redirect('/admin/users?saved=1')
}

const ChangePasswordSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: password(),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
  .refine((v) => v.next !== v.current, {
    path: ['next'],
    message: 'Choose a password different from the current one',
  })

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentUser()
  if (!me) redirect(LOGIN_PATH)
  const parsed = ChangePasswordSchema.safeParse({
    current: fd.get('current'),
    next: fd.get('next'),
    confirm: fd.get('confirm'),
  })
  if (!parsed.success) return { errors: fieldErrors(parsed.error) }
  await connectDb()
  const user = await User.findById(me.id)
  if (!user || !(await verifyPassword(parsed.data.current, user.passwordHash)))
    return { errors: { current: 'Current password is incorrect' } }
  user.passwordHash = await hashPassword(parsed.data.next)
  // every other device is signed out; this one gets a fresh session
  user.sessionVersion = (user.sessionVersion ?? 0) + 1
  await user.save()
  await startSession(String(user._id), user.sessionVersion)
  await audit({ user: user.email, action: 'password-change' })
  return { ok: true, message: 'Password changed. You have been signed out on every other device.' }
}
