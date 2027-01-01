import type { ReactNode } from 'react'

import { ContentImage } from '@/components/ui/ContentImage'
import { Tag } from '@/components/ui/Tag'
import { TextLink } from '@/components/ui/TextLink'
import type { Image, Link, TagTone } from '@/lib/content/schemas'

import { Breadcrumbs } from './Breadcrumbs'
import { StoryBlocks } from './StoryBlocks'

/** A news story or library article: title block, picture and body paragraphs. */
export function StoryPage({
  crumbs,
  title,
  tag,
  meta,
  summary,
  byline,
  image,
  body,
  footnote,
  back,
}: {
  crumbs: Link[]
  title: string
  tag?: { label: string; tone: TagTone }
  meta: string[]
  summary?: string
  /** author line under the summary (e.g. a link to the doctor's articles) */
  byline?: ReactNode
  image?: Image
  body: string[]
  footnote?: string
  back: Link
}) {
  return (
    <article className="story-page">
      <header className="story-page__head">
        <Breadcrumbs crumbs={[...crumbs, { label: title, href: '#' }]} />
        <p className="news-meta">
          {tag?.label && <Tag {...tag} />}
          {meta.filter(Boolean).join(' · ')}
        </p>
        <h1>{title}</h1>
        {summary && <p className="story-page__summary">{summary}</p>}
        {byline && <p className="story-page__byline">{byline}</p>}
      </header>
      {image && (
        <div className="story-page__art">
          <ContentImage
            image={image}
            sizes="(max-width: 960px) 100vw, 900px"
            priority
            className="cover-img"
          />
        </div>
      )}
      <div className="story-page__body">
        <StoryBlocks blocks={body} />
        {footnote && <p className="story-page__footnote">{footnote}</p>}
        <TextLink link={back} />
      </div>
    </article>
  )
}
