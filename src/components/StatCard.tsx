import type { StatCardItem } from '../data/mockData'

function StatCard({ title, value, description, icon, tone }: StatCardItem) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__decoration" aria-hidden="true">
        <div className="stat-card__glow" />
        <div className="stat-card__stamp">{renderAccent(icon)}</div>
      </div>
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

function renderAccent(icon: StatCardItem['icon']) {
  switch (icon) {
    case 'sources':
      return (
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M16 22c0-3.314 2.686-6 6-6h20c3.314 0 6 2.686 6 6v3c0 3.314-2.686 6-6 6H22c-3.314 0-6-2.686-6-6v-3Z" />
          <path d="M20 31v9c0 3.314 2.686 6 6 6h20c3.314 0 6-2.686 6-6v-9" />
          <path d="M25 24h14M25 39h22" />
          <circle cx="46" cy="24" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'articles':
      return (
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M21 14h18l10 10v26a4 4 0 0 1-4 4H21a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z" />
          <path d="M39 14v12h12M24 31h16M24 38h16M24 45h10" />
        </svg>
      )
    case 'tasks':
      return (
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="15" y="14" width="34" height="38" rx="8" />
          <path d="M24 14.5h16M24 25h16M24 34h16M24 43h10" />
          <path d="m18.5 25 2.5 2.5 4-5M18.5 34 21 36.5l4-5M18.5 43 21 45.5l4-5" />
        </svg>
      )
    case 'optimize':
      return (
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="29" cy="29" r="13" />
          <path d="m39 39 10 10M26 29h6M29 26v6" />
          <path d="m44 15 1.8 4.2L50 21l-4.2 1.8L44 27l-1.8-4.2L38 21l4.2-1.8L44 15Z" />
        </svg>
      )
  }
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
