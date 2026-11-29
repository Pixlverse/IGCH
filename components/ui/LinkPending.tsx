'use client'

import { useLinkStatus } from 'next/link'

/**
 * Invisible marker inside every internal link. While its navigation is
 * pending it carries `data-pending`, and CSS (`:root:has(...)`) shows the
 * page-wide progress bar and loader. No global state needed.
 */
export function LinkPending() {
  const { pending } = useLinkStatus()
  return (
    <span
      hidden
      className="link-pending"
      style={{ display: 'none' }}
      data-pending={pending || undefined}
    />
  )
}
