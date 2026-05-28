import type { ReactNode } from 'react'

type TopbarProps = {
  eyebrow?: string
  title: string
  description: string
  actions?: ReactNode
}

function Topbar({ eyebrow, title, description, actions }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar__content">
        {eyebrow ? <span className="topbar__eyebrow">{eyebrow}</span> : null}
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {actions ? <div className="topbar__actions">{actions}</div> : null}
    </header>
  )
}

export default Topbar
