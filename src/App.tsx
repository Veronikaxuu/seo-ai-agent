import { useEffect, useState } from 'react'
import './App.css'
import DashboardLayout from './components/DashboardLayout'
import SectionCard from './components/SectionCard'
import {
  navigationItems,
  placeholderMockSections,
  placeholderContent,
  type RouteId,
} from './data/mockData'
import ArticleGenerator from './pages/ArticleGenerator'
import ContentGenerationRecords from './pages/ContentGenerationRecords'
import DataSourceManagement from './pages/DataSourceManagement'
import Dashboard from './pages/Dashboard'
import PlaceholderPage from './pages/PlaceholderPage'
import RewriteCenter from './pages/RewriteCenter'
import TaskCenter from './pages/TaskCenter'
import WorkspaceLayout from './components/WorkspaceLayout'

const allRoutes: RouteId[] = [
  'dashboard',
  'data-sources',
  'article-generator',
  'rewrite-center',
  'task-center',
  'records',
  'export-settings',
]

function getRouteFromHash(hash: string): RouteId {
  const normalized = hash.replace('#', '') as RouteId
  return allRoutes.includes(normalized) ? normalized : 'dashboard'
}

function App() {
  const [currentRoute, setCurrentRoute] = useState<RouteId>(() => getRouteFromHash(window.location.hash))

  useEffect(() => {
    const syncRoute = () => {
      setCurrentRoute(getRouteFromHash(window.location.hash))
    }

    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  if (currentRoute === 'dashboard') {
    return (
      <DashboardLayout currentRoute={currentRoute} navigationItems={navigationItems}>
        <Dashboard />
      </DashboardLayout>
    )
  }

  if (currentRoute === 'data-sources') {
    return (
      <DashboardLayout
        currentRoute={currentRoute}
        navigationItems={navigationItems}
        showTopbar={false}
      >
        <DataSourceManagement />
      </DashboardLayout>
    )
  }

  if (currentRoute === 'article-generator') {
    return <ArticleGenerator />
  }

  if (currentRoute === 'rewrite-center') {
    return <RewriteCenter />
  }

  if (currentRoute === 'task-center') {
    return (
      <DashboardLayout currentRoute={currentRoute} navigationItems={navigationItems} showTopbar={false}>
        <TaskCenter />
      </DashboardLayout>
    )
  }

  if (currentRoute === 'records') {
    return (
      <DashboardLayout currentRoute={currentRoute} navigationItems={navigationItems} showTopbar={false}>
        <ContentGenerationRecords />
      </DashboardLayout>
    )
  }

  return (
    <WorkspaceLayout
      title={placeholderContent[currentRoute].title}
      subtitle="当前阶段先保留该页面的信息架构与页面进入路径，后续再补充真实的前端流程。"
      statusLabel="规划中"
      left={
        <SectionCard title="模块说明" description={placeholderContent[currentRoute].description}>
          <div className="placeholder-aside">
            <p>该模块将在下一阶段完善，包括页面主体结构、筛选、列表、操作按钮和更多 mock 交互。</p>
            <ul>
              <li>保持信息架构完整，方便作品集展示产品规划能力。</li>
              <li>当前点击导航可正常进入，不会出现空白页或路由错误。</li>
              <li>后续实现时会延续当前的浅色 B 端 SaaS 视觉体系。</li>
            </ul>
          </div>
        </SectionCard>
      }
      right={
        <PlaceholderPage
          title={placeholderContent[currentRoute].title}
          description={placeholderContent[currentRoute].description}
          sections={placeholderMockSections[currentRoute]}
        />
      }
    />
  )
}

export default App
