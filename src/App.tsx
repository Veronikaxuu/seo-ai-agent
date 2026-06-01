import { useEffect, useState } from 'react'
import './App.css'
import DashboardLayout from './components/DashboardLayout'
import { navigationItems, type RouteId } from './data/mockData'
import ArticleGenerator from './pages/ArticleGenerator'
import ContentGenerationRecords from './pages/ContentGenerationRecords'
import DataSourceManagement from './pages/DataSourceManagement'
import Dashboard from './pages/Dashboard'
import ExportSettings from './pages/ExportSettings'
import RewriteCenter from './pages/RewriteCenter'
import TaskCenter from './pages/TaskCenter'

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
      <DashboardLayout currentRoute={currentRoute} navigationItems={navigationItems} showTopbar={false}>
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

  if (currentRoute === 'export-settings') {
    return (
      <DashboardLayout currentRoute={currentRoute} navigationItems={navigationItems} showTopbar={false}>
        <ExportSettings />
      </DashboardLayout>
    )
  }

  return null
}

export default App
