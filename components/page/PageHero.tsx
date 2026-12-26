import clsx from 'clsx'
import type { ReactNode } from 'react'

import type { AccentTitle as AccentTitleContent, Link } from '@/lib/content/schemas'

import { Breadcrumbs } from './Breadcrumbs'

/** Renders `{before} <span class="accent">{accent}</span>{after}` with natural spacing. */
export function AccentTitle({ title }: { title: AccentTitleContent }) {
  return (
    <>
      {title.before}
      {title.before && title.accent && ' '}
      {title.accent && <span className="accent">{title.accent}</span>}
      {title.after}
    </>
  )
}

type PageHeroProps = {
  crumbs: Link[]
  title: AccentTitleContent
  lead?: string
  /** further intro paragraphs, styled like the lead */
  leadMore?: string[]
  /** `side`: the lead sits in a column beside the title (short titles, long intros) */
  leadPlacement?: 'below' | 'side'
  tag?: string
  /** right-hand column (illustration, count card…); omitted = full-width card */
  aside?: ReactNode
  /** `wide` gives the main card more of the row (group pages) */
  layout?: 'split' | 'wide'
  /** sits beside the title block on full-width heroes (e.g. filters) */
  side?: ReactNode
  children?: ReactNode
}

/** Shared top-of-page block: breadcrumb, H1 with one accented run, lead, extras. */
export function PageHero({
  crumbs,
  title,
  lead,
  leadMore = [],
  leadPlacement = 'below',
  tag,
  aside,
  layout = 'split',
  side,
  children,
}: PageHeroProps) {
  const intro = [lead, ...leadMore].filter(Boolean)
  const introSide = leadPlacement === 'side' && intro.length > 0
  const introBlock = intro.length > 0 && (
    <div className={clsx('page-hero__intro', introSide && 'page-hero__intro--side')}>
      {intro.map((text) => (
        <p key={text} className="page-hero__lead">
          {text}
        </p>
      ))}
    </div>
  )
  return (
    <section className={clsx('page-hero', aside ? `page-hero--${layout}` : 'page-hero--full')}>
      <div
        className={clsx(
          'page-hero__main',
          side && 'page-hero__main--side',
          introSide && 'page-hero__main--intro-side',
        )}
      >
        <div className="page-hero__body">
          <Breadcrumbs crumbs={crumbs} />
          {tag && <span className="tag page-hero__tag">{tag}</span>}
          <h1 className="page-hero__title">
            <AccentTitle title={title} />
          </h1>
          {!introSide && introBlock}
          {children}
        </div>
        {introSide && introBlock}
        {side}
      </div>
      {aside}
    </section>
  )
}
