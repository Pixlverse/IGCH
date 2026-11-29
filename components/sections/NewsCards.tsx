'use client'

import { Icon } from '@/components/icons/Icon'
import { ContentImage } from '@/components/ui/ContentImage'
import { SectionHead } from '@/components/ui/SectionHead'
import { isPlaceholder, SmartLink } from '@/components/ui/SmartLink'
import type { HomePage, News, Notices } from '@/lib/content/schemas'

import { useOpenTenders } from './useOpenTenders'

type Props = { copy: HomePage['news']; news: News; notices: Notices }

const PREVIEW = 3

/**
 * Home "news" block as three compact boxes: the lead story with its photo,
 * the latest announcements, and the tenders open today.
 */
export function NewsCards({ copy, news, notices }: Props) {
  const { lead } = news
  const announcements = notices.announcements.items
  const tenders = useOpenTenders(notices.tenders.items)
  const { cards } = copy
  const date = (item: { day: string; month: string }) =>
    item.day || item.month ? item : notices.dateTbc

  return (
    <section className="section" id="news">
      <SectionHead head={copy.head} />
      <div className="home-news" data-reveal="">
        {/* 1. the lead story, photo-led */}
        <SmartLink
          href={isPlaceholder(lead.href) ? '/news' : lead.href}
          className="home-news-card home-news-card--news"
        >
          {lead.image && (
            <span className="home-news-card__media">
              <ContentImage image={lead.image} sizes="(max-width: 960px) 100vw, 40vw" />
              {lead.badge && <span className="home-news-card__badge">{lead.badge}</span>}
            </span>
          )}
          <span className="home-news-card__body">
            <span className="home-news-card__eyebrow">
              <Icon name="megaphone" /> {cards.news.title}
            </span>
            <strong className="home-news-card__headline">{lead.title}</strong>
            {lead.meta && <small className="home-news-card__meta">{lead.meta}</small>}
            <span className="home-news-card__cta">
              {cards.news.cta} <Icon name="arrow" />
            </span>
          </span>
        </SmartLink>

        {/* 2. announcements: the latest few with their dates */}
        <SmartLink
          href="/news#announcements"
          className="home-news-card home-news-card--announcements"
        >
          <span className="home-news-card__head">
            <span className="home-news-card__eyebrow">
              <Icon name="doc" /> {cards.announcements.title}
            </span>
            <span className="home-news-card__count">{announcements.length}</span>
          </span>
          <ul className="home-news-card__list">
            {announcements.slice(0, PREVIEW).map((item, i) => (
              <li key={`${item.title}-${i}`}>
                <span className="home-news-card__date">
                  <b>{date(item).day}</b>
                  {date(item).month}
                </span>
                <span>{item.title}</span>
              </li>
            ))}
          </ul>
          <span className="home-news-card__cta">
            {cards.announcements.cta} <Icon name="arrow" />
          </span>
        </SmartLink>

        {/* 3. tenders open today, with closing dates */}
        <SmartLink href="/news#tenders" className="home-news-card home-news-card--tenders">
          <span className="home-news-card__head">
            <span className="home-news-card__eyebrow">
              <Icon name="file" /> {cards.tenders.title}
            </span>
            <span className="home-news-card__count">
              {tenders.length}
              <small>{cards.tenders.latestLabel}</small>
            </span>
          </span>
          {tenders.length > 0 ? (
            <ul className="home-news-card__list">
              {tenders.slice(0, PREVIEW).map((item, i) => (
                <li key={`${item.title}-${i}`}>
                  <span className="home-news-card__date">
                    <b>{date(item).day}</b>
                    {date(item).month}
                  </span>
                  <span>
                    {item.title}
                    {item.lastDate && <small>{item.lastDate}</small>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="home-news-card__empty">{cards.tenders.empty}</p>
          )}
          <span className="home-news-card__cta">
            {cards.tenders.cta} <Icon name="arrow" />
          </span>
        </SmartLink>
      </div>
    </section>
  )
}
