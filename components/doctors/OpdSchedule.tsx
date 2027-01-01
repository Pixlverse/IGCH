import { formatOpd } from '@/lib/content/format'
import type { Doctor } from '@/lib/content/schemas'

const DAY = '(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)'
/** leading day list: "Mon–Fri, " or "Mon, Wed, Fri, " (or the whole text) */
const DAYS_RE = new RegExp(
  `^((?:${DAY}(?:–${DAY})?)(?:\\s*,\\s*${DAY}(?:–${DAY})?)*)(?:\\s*,\\s*|$)`,
)

export type OpdRow = { days: string; times: string[] }
export type OpdParsed = { rows: OpdRow[]; notes: string[] }

/**
 * Splits free-text OPD timings ("Mon–Fri, 10:00 AM – 3:00 PM and 4:30 PM – 6:00 PM ·
 * Sat, 11:00 AM – 5:00 PM (subject to OT timings)") into day rows with one line
 * per session, plus any bracketed notes.
 */
export function parseOpd(doctor: Pick<Doctor, 'days' | 'timings'>): OpdParsed {
  const notes: string[] = []
  const text = formatOpd(doctor.timings).replace(/\s*\(([^)]*)\)/g, (_, note: string) => {
    notes.push(note.charAt(0).toUpperCase() + note.slice(1))
    return ''
  })
  const rows = text
    .split(' · ')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = DAYS_RE.exec(part)
      const days = match?.[1] ?? ''
      const rest = match ? part.slice(match[0].length) : part
      return { days, times: rest ? rest.split(/\s+and\s+/).map((time) => time.trim()) : [] }
    })
  // timings with no day names: take the days from the doctor's OPD day list
  const shortDays = doctor.days.map((day) => day.slice(0, 3)).join(', ')
  if (rows.length === 0 && shortDays) rows.push({ days: shortDays, times: [] })
  else if (rows.length === 1 && rows[0] && !rows[0].days) rows[0].days = shortDays
  return { rows, notes }
}

/** OPD timetable in the hospital's format; different days (e.g. Saturday) on a new line. */
export function OpdSchedule({
  doctor,
  className = 'opd-sched',
}: {
  doctor: Pick<Doctor, 'days' | 'timings'>
  className?: string
}) {
  const { rows, notes } = parseOpd(doctor)
  if (rows.length === 0) return null
  return (
    <div className={className}>
      {rows.map((row, i) => (
        <p key={i} className="opd-sched__line">
          {row.days}
          {row.days && row.times.length > 0 && ', '}
          {/* each time range stays on one line */}
          {row.times.map((time, t) => (
            <span key={t}>
              {t > 0 && ' and '}
              <span className="nowrap">{time}</span>
            </span>
          ))}
        </p>
      ))}
      {notes.map((note) => (
        <small key={note} className="opd-sched__note">
          {note}
        </small>
      ))}
    </div>
  )
}
