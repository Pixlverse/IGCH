import 'server-only'

import { cacheLife } from 'next/cache'

/*
 * IGCH's Google reviews, from the Google Places API (Place Details, "New" API).
 * Set GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID to show them; without both the
 * homepage section is hidden. Google returns at most five reviews, chosen by
 * Google. They are shown exactly as written, with the reviewer's name and
 * Google attribution, as Google's terms require: never edit or add reviews.
 * Refreshed about once a day, which keeps usage inside Google's free tier.
 */

export type GoogleReview = {
  author: string
  authorUrl: string
  rating: number
  when: string
  text: string
}

export type GoogleReviews = {
  rating: number
  count: number
  mapsUrl: string
  writeUrl: string
  reviews: GoogleReview[]
}

type PlaceResponse = {
  rating?: number
  userRatingCount?: number
  googleMapsUri?: string
  reviews?: {
    rating?: number
    relativePublishTimeDescription?: string
    text?: { text?: string }
    originalText?: { text?: string }
    authorAttribution?: { displayName?: string; uri?: string }
  }[]
}

export const reviewsConfigured = () =>
  Boolean(process.env.GOOGLE_PLACES_API_KEY && process.env.GOOGLE_PLACE_ID)

async function fetchReviews(placeId: string): Promise<GoogleReviews> {
  'use cache'
  cacheLife('days')
  const response = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
    {
      headers: {
        'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY ?? '',
        'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews',
      },
      signal: AbortSignal.timeout(8000),
    },
  )
  // thrown, not returned: a failed request is not cached
  if (!response.ok) throw new Error(`Google Places returned ${response.status}`)
  const place = (await response.json()) as PlaceResponse
  return {
    rating: place.rating ?? 0,
    count: place.userRatingCount ?? 0,
    mapsUrl: place.googleMapsUri ?? '',
    writeUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
    reviews: (place.reviews ?? []).flatMap((review) => {
      // the reviewer's own words, not Google's translation
      const text = (review.originalText?.text ?? review.text?.text ?? '').trim()
      const author = review.authorAttribution?.displayName ?? ''
      if (!text || !author) return []
      return [
        {
          author,
          authorUrl: review.authorAttribution?.uri ?? '',
          rating: review.rating ?? 0,
          when: review.relativePublishTimeDescription ?? '',
          text,
        },
      ]
    }),
  }
}

/** The reviews, or null when not configured or Google cannot be reached. */
export async function getGoogleReviews(): Promise<GoogleReviews | null> {
  const placeId = process.env.GOOGLE_PLACE_ID
  if (!reviewsConfigured() || !placeId) return null
  try {
    const result = await fetchReviews(placeId)
    return result.count > 0 ? result : null
  } catch (error) {
    console.error('[reviews] Google reviews unavailable', error)
    return null
  }
}
