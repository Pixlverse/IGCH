import Link from 'next/link'
import type { ComponentPropsWithoutRef } from 'react'

import { LinkPending } from './LinkPending'

type SmartLinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { href: string }

/** Link schemes content may use; anything else (javascript:, data:, …) is never a link. */
const SAFE_SCHEME = /^(https?:\/\/|mailto:|tel:)/i

const isInternalHref = (href: string) =>
  (href.startsWith('/') && !href.startsWith('//')) || (href.startsWith('#') && href.length > 1)

/** `#`, empty or an unsafe scheme: content that has no page to link to (yet). */
export const isPlaceholder = (href: string | undefined) =>
  !href || href === '#' || !(isInternalHref(href.trim()) || SAFE_SCHEME.test(href.trim()))

const isInternal = isInternalHref

/**
 * next/link for internal routes and in-page anchors, a plain <a> for tel:,
 * mailto: and external URLs, and plain text for placeholders (`#` / empty).
 */
export function SmartLink({ href, ...rest }: SmartLinkProps) {
  // no destination yet ('#' or empty): plain text, never a link that goes nowhere
  if (isPlaceholder(href)) {
    const { className, children, id, style } = rest
    return (
      <span className={className} id={id} style={style}>
        {children}
      </span>
    )
  }
  if (isInternal(href)) {
    const { children, ...linkProps } = rest
    return (
      <Link href={href} {...linkProps}>
        {children}
        {!href.startsWith('#') && <LinkPending />}
      </Link>
    )
  }
  const external = /^https?:\/\//.test(href)
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : null)}
      {...rest}
    />
  )
}
