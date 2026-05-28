import SectionCard from '../components/SectionCard'

type PlaceholderPageProps = {
  title: string
  description: string
}

function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="placeholder-page">
      <SectionCard title={title} description={description}>
        <div className="placeholder-card">
          <span className="placeholder-card__tag">Coming Next</span>
          <h3>该模块将在下一阶段完善</h3>
          <p>当前阶段先保留信息架构与进入路径，下一阶段将补充筛选、列表、操作流程与更完整的 mock 交互。</p>
          <a className="button button--secondary" href="#">
            返回 Dashboard
          </a>
        </div>
      </SectionCard>
    </div>
  )
}

export default PlaceholderPage
