import clsx from 'clsx'

import { ContentImage } from '@/components/ui/ContentImage'
import { SmartLink } from '@/components/ui/SmartLink'
import { Tag } from '@/components/ui/Tag'
import type { ArticleCardData } from '@/lib/content/library'

/**
 * Card for library articles and news items; the photo area shows only with a
 * photo. The title link covers the whole card, so the author line can be a
 * link of its own (links cannot be nested).
 */
export function ArticleCard({
  article,
  size = 'md',
  headingLevel = 3,
}: {
  article: ArticleCardData
  size?: 'sm' | 'md'
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <article
      className={clsx(
        'article-card',
        `article-card--${size}`,
        !article.image && 'article-card--text',
      )}
    >
      {article.image && (
        <span className="article-card__art">
          <ContentImage
            image={article.image}
            sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 25vw"
            className="cover-img"
          />
        </span>
      )}
      <span className="article-card__body">
        {article.tag && <Tag {...article.tag} />}
        <Heading>
          <SmartLink href={article.href} className="article-card__link">
            {article.title}
          </SmartLink>
        </Heading>
        {article.author && (
          <SmartLink href={article.author.href} className="article-card__author">
            {article.author.label}
          </SmartLink>
        )}
        {article.meta && <span className="article-card__meta">{article.meta}</span>}
      </span>
    </article>
  )
}
