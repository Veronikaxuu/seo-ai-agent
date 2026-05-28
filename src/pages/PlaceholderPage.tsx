import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import type { PlaceholderMockSection } from '../data/mockData'

type PlaceholderPageProps = {
  title: string
  description: string
  sections?: PlaceholderMockSection[]
}

function PlaceholderPage({ title, description, sections }: PlaceholderPageProps) {
  return (
    <div className="placeholder-page">
      <SectionCard title={title} description={description}>
        <div className="placeholder-card">
          <span className="placeholder-card__tag">Mock Overview</span>
          <h3>{title}</h3>
          <p>{description}</p>
          {sections?.length ? (
            <div className="placeholder-section-list">
              {sections.map((section) => (
                <div key={section.title} className={`placeholder-section placeholder-section--${section.tone}`}>
                  <div className="placeholder-section__header">
                    <strong>{section.title}</strong>
                  </div>
                  <div className="placeholder-section__body">
                    {section.items.map((item) => (
                      <div key={item.title} className="placeholder-item">
                        <div>
                          <strong>{item.title}</strong>
                          <p>{item.meta}</p>
                        </div>
                        <StatusBadge label={item.status} tone={item.statusTone} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>当前阶段先保留信息架构与进入路径，下一阶段将补充筛选、列表、操作流程与更完整的 mock 交互。</p>
          )}
          <a className="button button--secondary" href="#">
            返回 Dashboard
          </a>
        </div>
      </SectionCard>
    </div>
  )
}

export default PlaceholderPage
