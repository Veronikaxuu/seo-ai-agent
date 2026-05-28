import type { ReactNode } from 'react'
import type { NavigationItem, RouteId } from '../data/mockData'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

type DashboardLayoutProps = {
  currentRoute: RouteId
  navigationItems: NavigationItem[]
  children: ReactNode
}

function DashboardLayout({ currentRoute, navigationItems, children }: DashboardLayoutProps) {
  return (
    <div className="dashboard-layout">
      <Sidebar currentRoute={currentRoute} items={navigationItems} />
      <main className="dashboard-layout__main">
        <Topbar
          eyebrow="Dashboard"
          title="企业 SEO 文章自动生成发布助手"
          description="基于企业知识库、SEO 规则和 AI 生成能力，帮助内容运营人员快速产出可发布的 SEO 文章。"
          actions={
            <>
              <a className="button button--primary" href="#article-generator">
                AI文章生成
              </a>
              <a className="button button--secondary" href="#data-sources">
                添加数据源
              </a>
            </>
          }
        />
        <div className="dashboard-layout__body">{children}</div>
      </main>
    </div>
  )
}

export default DashboardLayout
