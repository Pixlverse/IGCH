/** Replaces `{name}` placeholders in editable copy, e.g. "Call {phone}". */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  )
}

/** Splits a template around one `{name}` placeholder so the value can be wrapped in markup. */
export function splitAround(template: string, key: string): [string, string] | null {
  const token = `{${key}}`
  const at = template.indexOf(token)
  return at === -1 ? null : [template.slice(0, at), template.slice(at + token.length)]
}

/** URL-safe id from a label, e.g. "Obstetrics & Gynaecology" → "obstetrics-gynaecology". */
export function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Formats a stored date (Date or ISO string) for display in India time, e.g.
 * "25 Oct 2026". Returns '' for empty or invalid values.
 */
export function formatDate(
  value: unknown,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
): string {
  if (!value || !(typeof value === 'string' || value instanceof Date)) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...options }).format(date)
}

type Figure = { key: string; value: string; label: string }

/**
 * Replaces {{key}}, {{key.label}} and {{key.number}} (the value without a
 * trailing "+", for sentences like "more than 7,000") in every string of a
 * content document. Unknown keys become empty so a deleted figure never shows
 * raw braces.
 */
export function fillFigures<T>(doc: T, figures: Figure[]): T {
  const byKey = new Map(figures.map((f) => [f.key, f]))
  const token = /\{\{\s*([a-z0-9-]+)(?:\.(label|number))?\s*\}\}/g
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string')
      return value.includes('{{')
        ? value.replace(token, (_, key: string, part?: string) => {
            const figure = byKey.get(key)
            if (!figure) return ''
            if (part === 'label') return figure.label
            if (part === 'number') return figure.value.replace(/\+$/, '')
            return figure.value
          })
        : value
    if (Array.isArray(value)) return value.map(walk)
    if (value && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]))
    return value
  }
  return walk(doc) as T
}

/** A department's own page when it has one, otherwise its doctors in the directory. */
export const deptHref = (href: string, name: string) =>
  href && href !== '#' ? href : `/doctors?speciality=${encodeURIComponent(name)}`

/**
 * Loose search key: lower case, accents and everything but letters and digits
 * removed, so "vpgangadharan", "V.P Gangadharan" and "dr.v.p. gangadharan"
 * all match "Dr. V.P. Gangadharan".
 */
export const searchKey = (text: string) =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

/** Drops a leading title so "gangadharan" and "vp gangadharan" still match without "Dr". */
const TITLES = /^(prof|dr|mr|mrs|ms)+/

/** True when every part of the query is found in the text (spaces and dots ignored). */
export function looseMatch(text: string, query: string) {
  const needle = searchKey(query).replace(TITLES, '')
  if (!needle) return true
  return searchKey(text).includes(needle)
}

/** A department's label in lists and filters: its full name when set, otherwise its name. */
export function deptLabel(department: { name: string; fullName?: string }) {
  return department.fullName || department.name
}

/** Filter options for a department list: the value is the name doctors use, the label is the list label. */
export function deptOptions(departments: { name: string; fullName?: string }[]) {
  return departments.map((d) => ({ value: d.name, label: deptLabel(d) }))
}

const DAY_NAMES: Record<string, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
  mon: 'Mon',
  tue: 'Tue',
  tues: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  thur: 'Thu',
  thurs: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
}
const DAY_WORD =
  '(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun)'
const TIME = '(\\d{1,2}:\\d{2} [AP]M)'

/**
 * The hospital's OPD style, whatever was typed in the admin:
 * "Mon–Sat, 11:00 AM – 1:00 PM and 4:30 PM – 6:00 PM". Three-letter days, a day
 * range joined by an en dash without spaces, 12-hour times with uppercase AM/PM,
 * and a spaced en dash between times. Text it does not recognise is kept.
 */
export function formatOpd(text: string): string {
  return (
    text
      // full or short day names → three letters
      .replace(
        new RegExp(`\\b${DAY_WORD}\\b\\.?`, 'gi'),
        (word) => DAY_NAMES[word.replace('.', '').toLowerCase()] ?? word,
      )
      // "Mon - Sat" / "Mon to Sat" → "Mon–Sat"
      .replace(
        /\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*(?:-|–|—|to)\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g,
        '$1–$2',
      )
      // "12 noon" → "12:00 PM"
      .replace(/\b12\s*noon\b/gi, '12:00 PM')
      // "9am", "9.30 a.m.", "4:30 pm" → "9:00 AM", "9:30 AM", "4:30 PM"
      .replace(
        /\b(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?\s*m\b\.?/gi,
        (_, hour: string, minutes: string | undefined, half: string) =>
          `${Number(hour)}:${minutes ?? '00'} ${half.toUpperCase()}M`,
      )
      // "9:00 AM-1:00 PM" / "9:00 AM to 1:00 PM" → "9:00 AM – 1:00 PM"
      .replace(new RegExp(`${TIME}\\s*(?:-|–|—|to)\\s*${TIME}`, 'g'), '$1 – $2')
      // sessions: "&" between times → "and"
      .replace(new RegExp(`${TIME}\\s*&\\s*(?=\\d)`, 'g'), '$1 and ')
      .replace(/\s{2,}/g, ' ')
      .trim()
  )
}
