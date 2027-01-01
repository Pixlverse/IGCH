import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { ArticleCard } from '@/components/page/ArticleCard'
import { Breadcrumbs } from '@/components/page/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { ContentImage } from '@/components/ui/ContentImage'
import { TextLink } from '@/components/ui/TextLink'
import { getDoctors, getLibrary } from '@/lib/content'
import { fill, slugify } from '@/lib/content/format'
import { articleCardData, authorHref } from '@/lib/content/library'
import { buildPageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

/** The author's articles and, when they are on the Doctors list, their details. */
async function findAuthor(slug: string) {
  const [library, doctors] = await Promise.all([getLibrary(), getDoctors()])
  const articles = library.articles.filter(
    (article) => article.doctor && slugify(article.doctor) === slug,
  )
  if (articles.length === 0) return null
  const name = articles[0]!.doctor
  const doctor = doctors.items.find((d) => slugify(d.name) === slug || (d.slug && d.slug === slug))
  return { name: doctor?.name ?? name, doctor, articles, library }
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const found = await findAuthor(slug)
  const title = found ? fill(found.library.doctorHeading, { doctor: found.name }) : ''
  const description = found ? fill(found.library.author.lead, { doctor: found.name }) : ''
  return buildPageMetadata({ title, description }, `/wellness-library/authors/${slug}`)
}

/** /wellness-library/authors/<doctor>: every Wellness Library article by one doctor. */
export default function AuthorPage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<div className="story-page story-page--loading" />}>
        <Author params={params} />
      </Suspense>
      <RevealOnScroll />
    </main>
  )
}

async function Author({ params }: Props) {
  const { slug } = await params
  const found = await findAuthor(slug)
  if (!found) notFound()
  const { name, doctor, articles, library } = found
  const copy = library.author
  const index = library.hero.crumbs.at(-1)
  const profileHref = doctor?.href.startsWith('/doctors/') ? doctor.href : ''
  return (
    <>
      <section className="page-hero page-hero--full author-hero">
        <div className="page-hero__main author-hero__main">
          {doctor?.image && (
            <div className="author-hero__photo">
              <ContentImage image={doctor.image} sizes="160px" className="cover-img" />
            </div>
          )}
          <div className="page-hero__body">
            <Breadcrumbs
              crumbs={[...library.hero.crumbs, { label: name, href: authorHref(name) }]}
            />
            <h1 className="page-hero__title">{fill(library.doctorHeading, { doctor: name })}</h1>
            {doctor && (doctor.title || doctor.department) && (
              <p className="author-hero__role">
                {[doctor.title, doctor.department].filter(Boolean).join(' · ')}
              </p>
            )}
            {copy.lead && <p className="page-hero__lead">{fill(copy.lead, { doctor: name })}</p>}
            {profileHref && copy.profileLabel && (
              <div className="btn-row page-hero__links">
                <Button href={profileHref} variant="dark">
                  {copy.profileLabel}
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="article-grid">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={articleCardData(article, library)} />
          ))}
        </div>
        {copy.backLabel && (
          <p className="author-back">
            <TextLink link={{ label: copy.backLabel, href: index?.href ?? '/wellness-library' }} />
          </p>
        )}
      </section>
    </>
  )
}
