import { Button } from '@/components/ui/Button'
import { SmartLink } from '@/components/ui/SmartLink'
import { ContentImage } from '@/components/ui/ContentImage'
import { Tag } from '@/components/ui/Tag'
import type { HomePage } from '@/lib/content/schemas'

export function Coop({ coop }: { coop: HomePage['coop'] }) {
  return (
    <section className="section">
      {coop.intro.heading && (
        <div className="coop-intro" data-reveal="">
          <div className="coop-intro__text">
            <h2 className="h2">{coop.intro.heading}</h2>
            <p>{coop.intro.body}</p>
          </div>
          {coop.intro.card.title && (
            <div className="coop-intro__card">
              <h3>{coop.intro.card.title}</h3>
              <p>{coop.intro.card.body}</p>
              {coop.intro.card.cta.label && (
                <SmartLink href={coop.intro.card.cta.href} className="coop-intro__link">
                  {coop.intro.card.cta.label} →
                </SmartLink>
              )}
            </div>
          )}
        </div>
      )}
      <div className="coop" data-reveal="">
        <div className="coop__body">
          <Tag {...coop.tag} />
          <h2>
            {coop.heading.main} <em>{coop.heading.emphasis}</em>
          </h2>
          <p>{coop.body}</p>
          {coop.points.length > 0 && (
            <div className="coop__points">
              {coop.points.map((point) => (
                <div key={point.title}>
                  <strong>{point.title}</strong>
                  <span>{point.caption}</span>
                </div>
              ))}
            </div>
          )}
          {coop.ctas.length > 0 && (
            <div className="coop__ctas">
              {coop.ctas.map((cta) => (
                <Button key={cta.label} href={cta.href} variant={cta.style}>
                  {cta.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="coop__art">
          <ContentImage
            image={coop.image}
            sizes="(max-width: 960px) 100vw, (min-width: 1560px) 600px, 40vw"
          />
        </div>
      </div>
    </section>
  )
}
