import NextImage from 'next/image'

/** Quality / empanelment marks in public/images, matched by name in a label. */
const LOGOS = [
  { key: 'nabh', src: '/images/nabh.webp', alt: 'NABH', width: 130, height: 91 },
  { key: 'cghs', src: '/images/cghs.webp', alt: 'CGHS', width: 796, height: 1018 },
  { key: 'echs', src: '/images/echs.webp', alt: 'ECHS', width: 962, height: 1142 },
] as const

/** Logos for every mark named in the label ("CGHS & ECHS Empanelled" → both). */
export function logosFor(label: string) {
  return LOGOS.filter((logo) => new RegExp(`\\b${logo.key}\\b`, 'i').test(label))
}

/** The marks named in `label`, each at the given height. Decorative: always shown beside the label text. */
export function AccreditationLogos({
  label,
  height = 22,
  className,
}: {
  label: string
  height?: number
  className?: string
}) {
  return logosFor(label).map((logo) => (
    <NextImage
      key={logo.key}
      src={logo.src}
      alt=""
      width={Math.round((logo.width / logo.height) * height)}
      height={height}
      className={className}
    />
  ))
}

/** The NABH quality mark. */
export function NabhLogo({ height = 22, className }: { height?: number; className?: string }) {
  return <AccreditationLogos label="NABH" height={height} className={className} />
}

/** An accreditation pill with its logo(s) when one is known. */
export function AccreditationBadge({ label }: { label: string }) {
  return (
    <span className="accred">
      <AccreditationLogos label={label} />
      {label}
    </span>
  )
}
