import type { ReactNode } from 'react'

import { ContentImage } from '@/components/ui/ContentImage'
import type { Image, Link } from '@/lib/content/schemas'

import { Breadcrumbs } from './Breadcrumbs'
import { AccentTitle } from './PageHero'

type Props = {
  crumbs: Link[]
  tag: string
  title: { before: string; accent: string; after: string }
  lead: string
  image?: Image
  /** highlight boxes under the hero: a big value and a short label */
  highlights: { value: string; label: string }[]
  /** buttons */
  children?: ReactNode
}

/**
 * The bigger, full-colour hero of a flagship page (Centre for Advanced Heart
 * Care): photo behind a deep gradient, large title, and highlight boxes.
 */
export function FeatureHero({ crumbs, tag, title, lead, image, highlights, children }: Props) {
  return (
    <section className="feature-hero">
      {image && (
        <div className="feature-hero__art" aria-hidden="true">
          <ContentImage image={{ ...image, alt: '' }} sizes="100vw" priority />
        </div>
      )}
      <div className="feature-hero__body">
        <Breadcrumbs crumbs={crumbs} />
        {tag && <span className="feature-hero__tag">{tag}</span>}
        <h1 className="feature-hero__title">
          <AccentTitle title={title} />
        </h1>
        {lead && <p className="feature-hero__lead">{lead}</p>}
        {children}
      </div>
      {highlights.length > 0 && (
        <ul className="feature-hero__highlights">
          {highlights.map((item) => (
            <li key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
