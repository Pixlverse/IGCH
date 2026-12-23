/*
 * Runs once when a server instance starts. In production it logs, loudly,
 * any setting the site cannot work safely without, so a misconfigured
 * deployment shows up in the hosting logs at once rather than when a patient
 * submits a form. It never stops the server: the public pages still work.
 * `pnpm preflight` runs the same checks (and more) before go-live.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return
  // the local test builds run without a database on purpose
  if (process.env.NEXT_DIST_DIR) return

  const problems: string[] = []
  const secret = (name: string) => {
    const value = process.env[name] ?? ''
    if (value.length < 32) problems.push(`${name} is missing or shorter than 32 characters`)
  }
  if (!process.env.MONGODB_URI)
    problems.push('MONGODB_URI is not set: appointment and contact requests cannot be stored')
  secret('SESSION_SECRET')
  secret('REVALIDATE_SECRET')
  if (!process.env.CLOUDINARY_URL)
    problems.push('CLOUDINARY_URL is not set: admin uploads will fail')
  if (!process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://'))
    problems.push('NEXT_PUBLIC_SITE_URL is not an https:// address')

  for (const problem of problems) console.error(`[config] ${problem}`)
}
