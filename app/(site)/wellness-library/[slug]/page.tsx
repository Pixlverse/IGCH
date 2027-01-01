import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { StoryPage } from '@/components/page/StoryPage'
import { SmartLink } from '@/components/ui/SmartLink'
import { getArticle, getDoctors } from '@/lib/content'
import { fill, searchKey } from '@/lib/content/format'
import { authorHref } from '@/lib/content/library'
import { buildPageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const found = await getArticle(slug)
  return buildPageMetadata(
    { title: found?.article.title ?? '', description: found?.article.summary ?? '' },
    `/wellness-library/${slug}`,
  )
}

/** A Wellness Library article (written in /admin). */
export default function ArticlePage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<div className="story-page story-page--loading" />}>
        <Article params={params} />
      </Suspense>
    </main>
  )
}

async function Article({ params }: Props) {
  const { slug } = await params
  const [found, doctors] = await Promise.all([getArticle(slug), getDoctors()])
  if (!found) notFound()
  const { article, library } = found
  // the author (a doctor) also stands as the medical reviewer
  const author = article.doctor
    ? doctors.items.find((d) => searchKey(d.name) === searchKey(article.doctor))
    : undefined
  const authorName = author?.name ?? article.doctor
  const reviewed = authorName
    ? fill(library.author.reviewedBy, {
        doctor: [authorName, author?.department].filter(Boolean).join(', '),
      })
    : article.reviewedBy
  const category = library.categories.find((c) => c.key === article.category)
  const index = library.hero.crumbs.at(-1)
  return (
    <StoryPage
      crumbs={library.hero.crumbs}
      title={article.title}
      tag={category && { label: category.label, tone: category.tone }}
      meta={[article.date, article.readTime]}
      summary={article.summary}
      byline={
        authorName && (
          <SmartLink href={authorHref(authorName)}>
            {fill(library.author.byline, { doctor: authorName })}
          </SmartLink>
        )
      }
      image={article.image}
      body={article.body}
      footnote={[reviewed, library.askDoctor.note].filter(Boolean).join(' — ')}
      back={{
        label: `Back to the ${index?.label ?? 'library'}`,
        href: index?.href ?? '/wellness-library',
      }}
    />
  )
}
