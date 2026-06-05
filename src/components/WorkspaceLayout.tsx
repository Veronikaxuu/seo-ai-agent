import type { ReactNode } from 'react'

type WorkspaceLayoutProps = {
  backHref?: string
  onBackClick?: () => void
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
    className?: string
  }
}

function WorkspaceLayout({
  backHref = '#',
  onBackClick,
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
      {!pageHeader ? (
        <header className="workspace-header">
          <div className="workspace-header__left">
            <a
              className="workspace-header__back"
              href={backHref}
              onClick={(event) => {
                if (onBackClick) {
                  event.preventDefault()
                  onBackClick()
                }
              }}
            >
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
      ) : null}

      {pageHeader ? (
        <section
          className={`page-title-banner workspace-title-banner page-title-banner--workspace ${pageHeader.className ?? ''}`.trim()}
        >
          <div className="page-title-banner__toolbar">
            <a
              className="button button--secondary button--small workspace-header__back"
              href={backHref}
              onClick={(event) => {
                if (onBackClick) {
                  event.preventDefault()
                  onBackClick()
                }
              }}
            >
              Back
            </a>
            <div className="workspace-header__status">
              <span className="workspace-header__status-dot" />
              {statusLabel}
            </div>
          </div>
          <div className="page-title-banner__content page-title-banner__content--workspace">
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
