'use client'

import clsx from 'clsx'
import { useState, type CSSProperties } from 'react'

import { Icon } from '@/components/icons/Icon'
import { deptHref, deptLabel, fill, splitAround } from '@/lib/content/format'
import type { Department, HomePage } from '@/lib/content/schemas'

type Copy = HomePage['specialities']

type Props = {
  departments: Department[]
  copy: Copy
  phone: { display: string; tel: string }
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * One list of every department, in the hospital's priority order, with a
 * search filter and a live "How it works" tracker:
 *   point to a department → step 1, open it → steps 2 and 3.
 */
export function SpecialitiesExplorer({ departments, copy, phone }: Props) {
  const steps = copy.journey.steps
  const stepCount = Math.max(steps.length, 1)

  const [query, setQuery] = useState('')
  const [done, setDone] = useState(0)
  const [deptHint, setDeptHint] = useState(steps[0]?.hint ?? '')

  const q = query.trim().toLowerCase()
  const matches = departments.map((d, i) =>
    `${pad(i + 1)} ${deptLabel(d)} ${d.shortName}`.toLowerCase().includes(q),
  )
  const shown = matches.filter(Boolean).length
  const help = splitAround(copy.helpText, 'phone')

  const pickDept = (name: string) => {
    setDeptHint(name)
    setDone((current) => Math.max(current, 1))
  }

  return (
    <div className="spec" data-reveal="">
      <div className="spec__bar">
        <div className="journey" aria-live="polite">
          <div className="journey__head">
            <span>{copy.journey.heading}</span>
            <span className="journey__count">
              <b id="journey-step">{Math.min(done + 1, stepCount)}</b>
              {` / ${stepCount}`}
            </span>
          </div>
          <div className="journey__bar">
            <i id="journey-bar" style={{ width: `${(done / stepCount) * 100}%` }}></i>
          </div>
          <ol className="journey__steps">
            {steps.map((step, i) => (
              <li
                key={step.label}
                className={clsx(i < done && 'is-done', i === done && 'is-active') || undefined}
              >
                <span className="journey__icon">
                  <svg className="ico" aria-hidden="true">
                    <use href={`#i-${step.icon}`} />
                  </svg>
                  <svg className="chk" aria-hidden="true">
                    <use href="#i-check" />
                  </svg>
                </span>
                <span>
                  <small>{step.label}</small>
                  <strong>{step.title}</strong>
                  <em id={i === 0 ? 'journey-dept' : undefined}>
                    {i === 0 ? deptHint : step.hint}
                  </em>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="spec__search">
          <label className="spec__filter">
            <Icon name="search" />
            <input
              type="search"
              id="spec-filter"
              placeholder={fill(copy.filterPlaceholder, { count: departments.length })}
              aria-label={copy.filterAriaLabel}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {help && (
            <p>
              {help[0]}
              <a href={`tel:${phone.tel}`}>{phone.display}</a>
              {help[1]}
            </p>
          )}
        </div>
      </div>

      <article className="spec-group spec-all">
        <ul className="dept-list dept-list--cols">
          {departments.map((dept, i) => (
            <li key={dept.name} hidden={!matches[i]}>
              <a
                href={deptHref(dept.href, dept.name)}
                className="dept"
                style={{ '--i': i } as CSSProperties}
                onMouseEnter={() => pickDept(deptLabel(dept))}
                onFocus={() => pickDept(deptLabel(dept))}
                onClick={() => {
                  setDeptHint(deptLabel(dept))
                  setDone(stepCount)
                }}
              >
                <span className="dept__no">{pad(i + 1)}</span>
                <span className="dept__name">{deptLabel(dept)}</span>
                <Icon name="arrow" />
              </a>
            </li>
          ))}
        </ul>
        <p className="spec-group__empty" hidden={shown > 0}>
          {copy.emptyText}
        </p>
      </article>
    </div>
  )
}
