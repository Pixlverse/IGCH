import { OpdSchedule } from '@/components/doctors/OpdSchedule'
import { formatOpd } from '@/lib/content/format'
import { Icon } from '@/components/icons/Icon'
import { Button } from '@/components/ui/Button'
import { ContentImage } from '@/components/ui/ContentImage'
import { Initials } from '@/components/ui/Initials'
import { SmartLink } from '@/components/ui/SmartLink'
import type { Doctor, DoctorsPage } from '@/lib/content/schemas'
import { authorHref } from '@/lib/content/library'

const SIZES = '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 400px'

/** Short day names for the OPD line ("Monday" → "Mon"). */
const shortDay = (day: string) => day.slice(0, 3)

/** OPD days and timings, or the fallback when neither is on record. */
export function opdText(doctor: Doctor, fallback: string) {
  // timings that already name their days ("Mon–Sat, 10 AM – 2 PM") stand alone
  if (doctor.hideOpd) return fallback
  if (/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/.test(formatOpd(doctor.timings)))
    return formatOpd(doctor.timings)
  const days = doctor.days.map(shortDay).join(', ')
  return [days, formatOpd(doctor.timings)].filter(Boolean).join(', ') || fallback
}

/**
 * Directory card: photo, name, designation, speciality, qualifications,
 * experience, languages, OPD days and timings, an "in today" badge, and
 * Book appointment / View profile.
 */
export function DoctorProfileCard({
  doctor,
  labels,
  bookingHref,
  inToday = false,
  blogCount = 0,
}: {
  doctor: Doctor
  labels: DoctorsPage['card']
  bookingHref: string
  inToday?: boolean
  /** their Wellness Library articles; a "Blogs" link shows when there are any */
  blogCount?: number
}) {
  const hasProfile = doctor.href.startsWith('/doctors/')
  // only real OPD days/timings; otherwise the "call to check" line
  const opd = opdText(doctor, '')
  // the booking form pre-selects this doctor
  const bookHref = bookingHref.startsWith('/')
    ? `${bookingHref}?doctor=${encodeURIComponent(doctor.name)}`
    : bookingHref

  return (
    <article className="doc-card">
      <div className="doc-card__art">
        {doctor.image ? (
          <ContentImage image={doctor.image} sizes={SIZES} />
        ) : (
          <Initials name={doctor.name} />
        )}
        {inToday && <span className="doc-card__in">{labels.inToday}</span>}
      </div>
      {/* seven fixed rows (empty when unknown) so cards line up across a grid row */}
      <div className="doc-card__body">
        <p className="doc-card__tags">
          {/* the "featured" flag is for the admin only: it is not shown on the website */}
          <span className="doc-card__dept">{doctor.department}</span>
        </p>
        <h3>
          {hasProfile ? <SmartLink href={doctor.href}>{doctor.name}</SmartLink> : doctor.name}
        </h3>
        <p className="doc-card__role">{doctor.designation || doctor.title}</p>
        <p className="doc-card__quals">
          {doctor.qualifications && (
            <>
              <span className="visually-hidden">{labels.qualifications}: </span>
              {doctor.qualifications}
            </>
          )}
        </p>
        <p className="doc-card__badges">
          {doctor.experience && (
            <span>
              <strong>{doctor.experience}</strong> {labels.experience.toLowerCase()}
            </span>
          )}
          {doctor.languages && (
            <span>
              <span className="visually-hidden">{labels.languages}: </span>
              {doctor.languages}
            </span>
          )}
        </p>
        {opd ? (
          <div className="doc-card__opd">
            <Icon name="calendar" />
            <div>
              <small>{labels.opd}</small>
              <OpdSchedule doctor={doctor} />
            </div>
          </div>
        ) : labels.opdFallback && !doctor.hideOpd ? (
          <div className="doc-card__opd doc-card__opd--call">
            <Icon name="phone" />
            <div>
              <small>{labels.opd}</small>
              <p>{labels.opdFallback}</p>
            </div>
          </div>
        ) : (
          // keeps the card's row so names and buttons still line up across the grid
          <span className="doc-card__opd-slot" />
        )}
        <div className="doc-card__actions">
          {labels.book && (
            <Button href={bookHref} variant="dark">
              {labels.book}
            </Button>
          )}
          {hasProfile && labels.profile && (
            <Button
              href={doctor.href}
              variant="light"
              aria-label={`${labels.profile}: ${doctor.name}`}
            >
              {labels.profile}
            </Button>
          )}
          {(blogCount > 0 || doctor.blogUrl) && labels.blogs && (
            <Button
              href={blogCount > 0 ? authorHref(doctor.name) : doctor.blogUrl}
              variant="light"
              aria-label={`${labels.blogs}: ${doctor.name}`}
            >
              {labels.blogs}
              {blogCount > 0 && ` (${blogCount})`}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
