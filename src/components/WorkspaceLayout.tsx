import type { ReactNode } from 'react'

type WorkspaceLayoutProps = {
  backHref?: string
  title: string
  subtitle: string
  statusLabel: string
  onTitleChange?: (value: string) => void
  left: ReactNode
  right: ReactNode
}

function WorkspaceLayout({
  backHref = '#',
  title,
  subtitle,
  statusLabel,
  onTitleChange,
  left,
  right,
}: WorkspaceLayoutProps) {
  return (
    <div className="workspace-layout">
      <header className="workspace-header">
        <div className="workspace-header__left">
          <a className="workspace-header__back" href={backHref}>
            Back
          </a>
          <div>
            <input
              className="workspace-header__title"
              value={title}
              readOnly={!onTitleChange}
              onChange={(event) => onTitleChange?.(event.target.value)}
            />
            <p>{subtitle}</p>
          </div>
        </div>
        <div className="workspace-header__status">
          <span className="workspace-header__status-dot" />
          {statusLabel}
        </div>
      </header>

      <div className="workspace-layout__body">
        <aside className="workspace-layout__left">{left}</aside>
        <section className="workspace-layout__right">{right}</section>
      </div>
    </div>
  )
}

export default WorkspaceLayout
