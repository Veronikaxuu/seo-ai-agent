import type { ReactNode } from 'react'

type WorkspaceLayoutProps = {
  backHref?: string
  title: string
  subtitle: string
  statusLabel: string
  onTitleChange?: (value: string) => void
  left: ReactNode
  right: ReactNode
  pageHeader?: {
    eyebrow: string
    title: string
    description: string
  }
}

function WorkspaceLayout({
  backHref = '#',
  title,
  subtitle,
  statusLabel,
  onTitleChange,
  left,
  right,
  pageHeader,
}: WorkspaceLayoutProps) {
  return (
    <div className="workspace-layout">
      <header className="workspace-header">
        <div className="workspace-header__left">
          <a className="workspace-header__back" href={backHref}>
            Back
          </a>
          {!pageHeader ? (
            <div>
              <input
                className="workspace-header__title"
                value={title}
                readOnly={!onTitleChange}
                onChange={(event) => onTitleChange?.(event.target.value)}
              />
              <p>{subtitle}</p>
            </div>
          ) : null}
        </div>
        <div className="workspace-header__status">
          <span className="workspace-header__status-dot" />
          {statusLabel}
        </div>
      </header>

      {pageHeader ? (
        <section className="page-title-banner">
          <div>
            <span className="page-title-banner__tag">{pageHeader.eyebrow}</span>
            <h1>{pageHeader.title}</h1>
            <p>{pageHeader.description}</p>
          </div>
        </section>
      ) : null}

      <div className="workspace-layout__body">
        <aside className="workspace-layout__left">{left}</aside>
        <section className="workspace-layout__right">{right}</section>
      </div>
    </div>
  )
}

export default WorkspaceLayout
