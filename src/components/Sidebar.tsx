import type { NavigationItem, RouteId } from '../data/mockData'

type SidebarProps = {
  currentRoute: RouteId
  items: NavigationItem[]
}

function Sidebar({ currentRoute, items }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__eyebrow">AI PM Portfolio</span>
        <h1>企业 SEO 文章自动生成发布助手</h1>
        <p>面向企业内容运营团队的 AI Web App Demo，用于展示知识沉淀、文章生成、改写复用与发布链路。</p>
      </div>

      <nav className="sidebar__nav" aria-label="主导航">
        {items.map((item) => (
          <a
            key={item.id}
            href={item.id === 'dashboard' ? '#' : `#${item.id}`}
            className={`sidebar__link ${currentRoute === item.id ? 'sidebar__link--active' : ''}`}
          >
            <span className="sidebar__link-title">{item.label}</span>
            <span className="sidebar__link-helper">{item.helper}</span>
          </a>
        ))}
      </nav>

      <div className="sidebar__note">
        <span className="sidebar__note-tag">Stage 1</span>
        <p>当前阶段聚焦整体产品框架、Dashboard、AI文章生成工作台与智能改写中心基础体验。</p>
      </div>
    </aside>
  )
}

export default Sidebar
