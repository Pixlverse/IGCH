import clsx from 'clsx'

import { Icon } from '@/components/icons/Icon'
import type { HomePage } from '@/lib/content/schemas'

/** Key numbers as one deep-green band under the hero, each with an icon. */
export function Stats({ stats, className }: { stats: HomePage['stats']; className?: string }) {
  if (stats.items.length === 0) return null
  return (
    <section className={clsx('stats', className)} aria-label={stats.ariaLabel || undefined}>
      {stats.items.map((stat) => (
        <div
          key={stat.value + stat.caption}
          className={clsx('stat', stat.style !== 'plain' && `stat--${stat.style}`)}
        >
          <span className="stat__icon" aria-hidden="true">
            <Icon name={stat.icon} />
          </span>
          <strong>{stat.value}</strong>
          <p>{stat.caption}</p>
        </div>
      ))}
    </section>
  )
}
