import type { ReactNode } from 'react'

type SectionCardProps = {
  title: string
  description?: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}

function SectionCard({ title, description, aside, children, className = '' }: SectionCardProps) {
  return (
    <section className={`section-card ${className}`.trim()}>
      <header className="section-card__header">
        <div>
          <h3>{title}</h3>
          {description ? <p>{description}</p> : null}
        </div>
        {aside ? <div className="section-card__aside">{aside}</div> : null}
      </header>
      <div className="section-card__body">{children}</div>
    </section>
  )
}

export default SectionCard
