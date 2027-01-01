import { Button } from '@/components/ui/Button'
import { SectionHead } from '@/components/ui/SectionHead'
import { fill } from '@/lib/content/format'
import { getGoogleReviews } from '@/lib/content/reviews'
import type { HomePage } from '@/lib/content/schemas'

function Stars({ rating, label }: { rating: number; label?: string }) {
  const full = Math.round(rating)
  return (
    <span className="stars" role="img" aria-label={label ?? `${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden="true" className={n <= full ? 'stars__on' : undefined}>
          ★
        </span>
      ))}
    </span>
  )
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')

/**
 * IGCH's Google rating and reviews, exactly as Google returns them (no editing,
 * no written testimonials of our own). Renders nothing until GOOGLE_PLACE_ID
 * and GOOGLE_PLACES_API_KEY are set, or when Google cannot be reached.
 */
export async function Testimonials({ copy }: { copy: HomePage['testimonials'] }) {
  const google = await getGoogleReviews()
  if (!google) return null
  const rating = google.rating.toFixed(1)
  return (
    <section className="section" id="reviews">
      <SectionHead head={copy.head} />
      <div className="reviews" data-reveal="">
        <div className="reviews__summary">
          <strong className="reviews__score">{rating}</strong>
          <Stars rating={google.rating} label={`Rated ${rating} out of 5 on Google`} />
          <p>{fill(copy.countLabel, { count: google.count.toLocaleString('en-IN') })}</p>
          <div className="reviews__actions">
            {google.mapsUrl && copy.seeAllLabel && (
              <Button href={google.mapsUrl} variant="dark">
                {copy.seeAllLabel}
              </Button>
            )}
            {copy.writeLabel && (
              <Button href={google.writeUrl} variant="light">
                {copy.writeLabel}
              </Button>
            )}
          </div>
          {copy.attribution && <small className="reviews__attribution">{copy.attribution}</small>}
        </div>
        <ul className="reviews__list">
          {google.reviews.map((review, i) => (
            <li key={`${review.author}-${i}`} className="review">
              <div className="review__head">
                <span className="review__avatar" aria-hidden="true">
                  {initials(review.author)}
                </span>
                <span>
                  {review.authorUrl ? (
                    <a href={review.authorUrl} className="review__author" rel="noopener nofollow">
                      {review.author}
                    </a>
                  ) : (
                    <span className="review__author">{review.author}</span>
                  )}
                  <small>{review.when}</small>
                </span>
              </div>
              <Stars rating={review.rating} />
              <p className="review__text">{review.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
