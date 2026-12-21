import clsx from 'clsx'

import { DeptCard } from '@/components/page/DeptCard'
import { ContentImage } from '@/components/ui/ContentImage'
import { SectionHead } from '@/components/ui/SectionHead'
import { SmartLink } from '@/components/ui/SmartLink'
import { Tag } from '@/components/ui/Tag'
import { TextLink } from '@/components/ui/TextLink'
import type { Specialities, SpecialitiesHub } from '@/lib/content/schemas'

/** 1 · 2 · 3 journey strip under the hero. The last step is highlighted. */
export function HubSteps({ steps }: { steps: SpecialitiesHub['steps'] }) {
  if (steps.length === 0) return null
  return (
    <ol className="hub-steps">
      {steps.map((step, i) => (
        <li key={step.title}>
          <SmartLink
            href={step.href}
            className={clsx('hub-step', i === steps.length - 1 && 'is-lit')}
          >
            <span className="hub-step__no">{i + 1}</span>
            <span>
              <strong>{step.title}</strong>
              <small>{step.hint}</small>
            </span>
          </SmartLink>
        </li>
      ))}
    </ol>
  )
}

/** Every department A–Z, each tile opening its page (or its doctors). */
export function AllDepartments({
  copy,
  specialities,
}: {
  copy: SpecialitiesHub['departments']
  specialities: Specialities
}) {
  const departments = specialities.groups
    .flatMap((group) => group.departments)
    .sort((a, b) => (a.shortName || a.name).localeCompare(b.shortName || b.name))
  if (departments.length === 0) return null
  return (
    <section className="section" id="departments">
      <SectionHead head={copy.head} />
      <div className="dept-grid" data-reveal="">
        {departments.map((dept, i) => (
          <DeptCard key={dept.name} department={dept} index={i} linkLabel={copy.linkLabel} />
        ))}
      </div>
    </section>
  )
}

export function CentreCards({ centres }: { centres: SpecialitiesHub['centres'] }) {
  if (centres.items.length === 0) return null
  return (
    <section className="section">
      <SectionHead head={centres.head} />
      <div className="centre-cards" data-reveal="">
        {centres.items.map((centre) => (
          <article key={centre.title} className="centre-tile">
            {centre.image && (
              <div className="centre-tile__art">
                <ContentImage
                  image={centre.image}
                  sizes="(max-width: 960px) 100vw, 33vw"
                  className="art-photo"
                />
              </div>
            )}
            <div className="centre-tile__body">
              <Tag {...centre.tag} />
              <h3>{centre.title}</h3>
              <p>{centre.body}</p>
              <TextLink link={centre.link} />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
