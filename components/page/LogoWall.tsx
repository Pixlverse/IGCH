import { ContentImage } from '@/components/ui/ContentImage'
import type { InfoSection } from '@/lib/content/schemas'

/** Grid of partner logos on white tiles; a logo without an image shows its name. */
export function LogoWall({
  logos,
  className = 'logo-wall',
}: {
  logos: InfoSection['logos']
  className?: string
}) {
  if (logos.length === 0) return null
  return (
    <ul className={className}>
      {logos.map((logo) => (
        <li key={logo.name} title={logo.name}>
          {logo.image ? (
            <ContentImage image={logo.image} sizes="180px" alt={logo.name} />
          ) : (
            <span>{logo.name}</span>
          )}
        </li>
      ))}
    </ul>
  )
}
