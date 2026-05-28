import type { StatCardItem } from '../data/mockData'

function StatCard({ title, value, description, icon, tone }: StatCardItem) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__icon" aria-hidden="true">
        {renderIcon(icon)}
      </div>
      <div className="stat-card__content">
        <span className="stat-card__title">{title}</span>
        <strong>{value}</strong>
        <p>{description}</p>
      </div>
    </article>
  )
}

function renderIcon(icon: StatCardItem['icon']) {
  switch (icon) {
    case 'sources':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="5" width="16" height="5" rx="2" />
          <rect x="4" y="14" width="16" height="5" rx="2" />
          <path d="M8 8h.01M8 17h.01" />
        </svg>
      )
    case 'articles':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 4.5h8l3 3V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z" />
          <path d="M15 4.5v4h4M8.5 12h7M8.5 15.5h7" />
        </svg>
      )
    case 'tasks':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M8 6h12M8 12h12M8 18h12" />
          <path d="m3.5 6.5 1.5 1.5 2.5-3M3.5 12.5 5 14l2.5-3M3.5 18.5 5 20l2.5-3" />
        </svg>
      )
    case 'optimize':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3v18M3 12h18" />
          <circle cx="12" cy="12" r="8" />
        </svg>
      )
  }
}

export default StatCard
