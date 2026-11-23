'use client'

import clsx from 'clsx'
import { useEffect, useState } from 'react'

type TocItem = { key: string; heading: string }

/**
 * "On this page" for a doctor's profile. The section being read is
 * highlighted as the page scrolls (scroll-spy), and clicking jumps to it.
 */
export function ProfileToc({ label, sections }: { label: string; sections: TocItem[] }) {
  const [active, setActive] = useState(sections[0]?.key ?? '')

  useEffect(() => {
    const targets = sections
      .map((section) => document.getElementById(section.key))
      .filter((el): el is HTMLElement => el !== null)
    if (targets.length === 0) return
    // a section counts as "current" while it crosses a band a little below the sticky header
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-30% 0px -55% 0px' },
    )
    for (const target of targets) observer.observe(target)
    return () => observer.disconnect()
  }, [sections])

  return (
    <nav className="profile__toc" aria-label={label}>
      <p>{label}</p>
      <ol>
        {sections.map((section) => (
          <li key={section.key}>
            <a
              href={`#${section.key}`}
              className={clsx(active === section.key && 'is-active')}
              aria-current={active === section.key ? 'location' : undefined}
              onClick={() => setActive(section.key)}
            >
              {section.heading}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
