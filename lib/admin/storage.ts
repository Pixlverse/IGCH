import 'server-only'

import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary'
import sharp from 'sharp'

import type { Image } from '@/lib/content/schemas'

/*
 * File uploads from the admin.
 *
 * - Production: Cloudinary (set CLOUDINARY_URL=cloudinary://key:secret@cloud).
 * - Local development without Cloudinary: files are written to .data/uploads
 *   and served by app/uploads/[file]/route.ts (public/ is only read at build
 *   time by `next start`). Not available on Vercel (read-only filesystem).
 */

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const FOLDER = 'igch'

export class UploadError extends Error {}

const cloudinaryEnabled = () => Boolean(process.env.CLOUDINARY_URL)

function assertUploadsAvailable() {
  if (!cloudinaryEnabled() && process.env.VERCEL)
    throw new UploadError(
      'Uploads need Cloudinary: set CLOUDINARY_URL in the Vercel project settings.',
    )
}

function checkFile(file: File, types: string[], label: string) {
  if (!types.includes(file.type))
    throw new UploadError(`${label} must be ${types.map((t) => t.split('/')[1]).join(', ')}.`)
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`${label} must be 3 MB or smaller.`)
}

function toCloudinary(buffer: Buffer, resourceType: 'image' | 'raw', filename: string) {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: FOLDER,
          resource_type: resourceType,
          // raw files keep their extension so browsers open PDFs correctly
          ...(resourceType === 'raw' && { public_id: `${randomUUID()}-${safeName(filename)}` }),
        },
        (error, result) =>
          error || !result ? reject(error ?? new Error('Upload failed')) : resolve(result),
      )
      .end(buffer)
  })
}

const safeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .slice(-80)

export const LOCAL_UPLOAD_DIR = join(process.cwd(), '.data', 'uploads')

async function toLocalUploads(buffer: Buffer, filename: string) {
  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true })
  const name = `${randomUUID().slice(0, 8)}-${safeName(filename)}`
  await writeFile(join(LOCAL_UPLOAD_DIR, name), buffer)
  return `/uploads/${name}`
}

/** Formats sharp may read, by what the file really is (not what the browser says). */
const IMAGE_FORMATS = new Set(['jpeg', 'png', 'webp', 'heif'])
/** Larger photos are scaled down: the site never shows them bigger. */
const MAX_IMAGE_SIDE = 2400

/**
 * Re-encodes an uploaded photo: confirms it really is an image, turns it the
 * right way up, scales very large photos down and drops all metadata (camera
 * details, GPS location) before anything is stored.
 */
async function cleanImage(input: Buffer): Promise<{ buffer: Buffer; ext: string }> {
  let format: string | undefined
  try {
    ;({ format } = await sharp(input, { limitInputPixels: 50_000_000 }).metadata())
  } catch {
    throw new UploadError('This file is not a readable image.')
  }
  if (!format || !IMAGE_FORMATS.has(format))
    throw new UploadError('Image must be a JPEG, PNG, WebP or AVIF photo.')
  const image = sharp(input, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize(MAX_IMAGE_SIDE, MAX_IMAGE_SIDE, { fit: 'inside', withoutEnlargement: true })
  // keep transparency for logos (PNG); photos become JPEG
  return format === 'png'
    ? { buffer: await image.png().toBuffer(), ext: 'png' }
    : { buffer: await image.jpeg({ quality: 86, mozjpeg: true }).toBuffer(), ext: 'jpg' }
}

const withExt = (name: string, ext: string) => `${name.replace(/\.[^.]*$/, '')}.${ext}`

/** Uploads a photo and returns it with its intrinsic size (for next/image). */
export async function uploadImage(file: File, alt: string): Promise<Image> {
  assertUploadsAvailable()
  checkFile(file, IMAGE_TYPES, 'Image')
  const { buffer, ext } = await cleanImage(Buffer.from(await file.arrayBuffer()))
  const name = withExt(file.name, ext)
  if (cloudinaryEnabled()) {
    const result = await toCloudinary(buffer, 'image', name)
    return { src: result.secure_url, width: result.width, height: result.height, alt }
  }
  const { width, height } = await sharp(buffer).metadata()
  if (!width || !height) throw new UploadError('Could not read the image size.')
  return { src: await toLocalUploads(buffer, name), width, height, alt }
}

/** Uploads a PDF (notice / tender document). */
export async function uploadDocument(file: File): Promise<{ url: string; name: string }> {
  assertUploadsAvailable()
  checkFile(file, ['application/pdf'], 'Document')
  const buffer = Buffer.from(await file.arrayBuffer())
  // a real PDF starts with "%PDF-"; anything else (HTML, scripts) is refused
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-')
    throw new UploadError('Document must be a PDF file.')
  const url = cloudinaryEnabled()
    ? (await toCloudinary(buffer, 'raw', file.name)).secure_url
    : await toLocalUploads(buffer, file.name)
  return { url, name: file.name }
}
