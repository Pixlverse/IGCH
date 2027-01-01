'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useState, useSyncExternalStore } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Icon } from '@/components/icons/Icon'
import { ArticleCard } from '@/components/page/ArticleCard'
import { PageHero } from '@/components/page/PageHero'
import { Pagination } from '@/components/page/Pagination'
import { ContentImage } from '@/components/ui/ContentImage'
import { SmartLink } from '@/components/ui/SmartLink'
import { Tag } from '@/components/ui/Tag'
import { fill, searchKey } from '@/lib/content/format'
import { articleCardData } from '@/lib/content/library'
import type { Library } from '@/lib/content/schemas'

const SearchSchema = z.object({ q: z.string().trim().max(200) })
type SearchValues = z.infer<typeof SearchSchema>

const noSubscribe = () => () => {}
const readDoctor = () => new URLSearchParams(window.location.search).get('doctor') ?? ''

/**
 * Wellness Library: search + category filter over the article list, paged in
 * the browser. `?doctor=<name>` (a doctor's "View blogs") shows their articles.
 */
export function LibraryView({ library }: { library: Library }) {
  const urlDoctor = useSyncExternalStore(noSubscribe, readDoctor, () => '')
  const [doctorCleared, setDoctorCleared] = useState(false)
  const doctor = doctorCleared ? '' : urlDoctor
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [pageNo, setPageNo] = useState(1)
  const { register, handleSubmit } = useForm<SearchValues>({
    resolver: zodResolver(SearchSchema),
    defaultValues: { q: '' },
  })

  const { hero } = library
  const needle = query.toLowerCase()
  const labelOf = (key: string) => library.categories.find((c) => c.key === key)?.label ?? ''
  const byDoctor = doctor
    ? library.articles.filter((article) => searchKey(article.doctor) === searchKey(doctor))
    : []
  const matches = (doctor && byDoctor.length > 0 ? byDoctor : library.articles).filter(
    (article) =>
      (!category || article.category === category) &&
      (!needle ||
        `${article.title} ${article.summary} ${labelOf(article.category)}`
          .toLowerCase()
          .includes(needle)),
  )
  const pageCount = Math.max(1, Math.ceil(matches.length / library.pageSize))
  const visible = matches.slice((pageNo - 1) * library.pageSize, pageNo * library.pageSize)
  const featured =
    !category && !needle && !doctor ? library.articles.find((a) => a.featured) : undefined
  const featuredCategory = library.categories.find((c) => c.key === featured?.category)

  const choose = (key: string) => {
    setCategory(key)
    setPageNo(1)
  }

  return (
    <>
      <PageHero crumbs={hero.crumbs} title={hero.title} lead={hero.lead}>
        <form
          className="search-form library-search"
          role="search"
          onSubmit={handleSubmit(({ q }) => {
            setQuery(q)
            setPageNo(1)
          })}
        >
          <label className="search-label" htmlFor="library-q">
            {hero.search.label}
          </label>
          <div className="search">
            <input
              id="library-q"
              type="search"
              placeholder={hero.search.placeholder}
              {...register('q', { onChange: (e) => !e.target.value && setQuery('') })}
            />
            <button className="btn btn--dark" type="submit" aria-label={hero.search.buttonLabel}>
              <Icon name="search" />
              <span>{hero.search.buttonLabel}</span>
            </button>
          </div>
        </form>
        <div className="pills library-filters" role="group" aria-label={hero.filterLabel}>
          {[{ key: '', label: hero.allLabel }, ...library.categories].map((c) => (
            <button
              key={c.key || 'all'}
              type="button"
              className="pill"
              aria-pressed={category === c.key}
              onClick={() => choose(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </PageHero>

      {featured && (
        <SmartLink href={featured.href} className="library-feature">
          {featured.image && (
            <span className="library-feature__art">
              <ContentImage
                image={featured.image}
                sizes="(max-width: 960px) 100vw, 45vw"
                className="cover-img"
              />
            </span>
          )}
          <span className="library-feature__body">
            <span className="news-meta">
              {featuredCategory && (
                <Tag label={featuredCategory.label} tone={featuredCategory.tone} />
              )}
              {featured.readTime}
            </span>
            <h2>{featured.title}</h2>
            {featured.summary && <p>{featured.summary}</p>}
            {featured.doctor ? (
              <small>{fill(library.author.byline, { doctor: featured.doctor })}</small>
            ) : (
              featured.reviewedBy && <small>{featured.reviewedBy}</small>
            )}
            <span className="library-feature__link">{library.featuredLinkLabel}</span>
          </span>
        </SmartLink>
      )}

      <section className="section" aria-live="polite">
        {doctor && (
          <div className="library-doctor">
            <p>
              <strong>{fill(library.doctorHeading, { doctor })}</strong>
              {byDoctor.length === 0 && <span>{fill(library.doctorEmpty, { doctor })}</span>}
            </p>
            <button type="button" className="btn btn--light" onClick={() => setDoctorCleared(true)}>
              {library.doctorClear}
            </button>
          </div>
        )}
        <h2 className="h2 library__title">{library.latestHeading}</h2>
        {visible.length > 0 ? (
          <div className="article-grid">
            {visible.map((article) => (
              <ArticleCard key={article.id} article={articleCardData(article, library)} />
            ))}
          </div>
        ) : (
          <p className="finder__empty">{library.emptyText}</p>
        )}
        <Pagination
          page={pageNo}
          pageCount={pageCount}
          onChange={setPageNo}
          label={library.latestHeading}
        />
      </section>
    </>
  )
}
