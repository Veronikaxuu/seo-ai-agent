import { useEffect, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { flowSteps, quickActions, recentTasks, type StatCardItem } from '../data/mockData'
import { getDashboardStats, type DashboardStats } from '../lib/dashboardStats'

function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)

  useEffect(() => {
    let isActive = true

    const loadStats = async () => {
      const nextStats = await getDashboardStats()

      if (!isActive) {
        return
      }

      setStats(nextStats)
    }

    void loadStats()

    return () => {
      isActive = false
    }
  }, [])

  const dashboardStats: StatCardItem[] = [
    {
      title: '已配置数据源',
      value: stats ? String(stats.dataSourceCount) : '--',
      description: '官网资料、文本资料和行业文章已沉淀为知识库内容。',
      icon: 'sources',
      tone: 'purple',
    },
    {
      title: '已生成文章',
      value: stats ? String(stats.generatedArticleCount) : '--',
      description: '覆盖产品介绍、问题解答、对比测评与行业资讯。',
      icon: 'articles',
      tone: 'pink',
    },
    {
      title: '本月生成任务',
      value: stats ? String(stats.monthlyTaskCount) : '--',
      description: '本月新增的正式文章与草稿任务数量。',
      icon: 'tasks',
      tone: 'green',
    },
    {
      title: '待优化文章',
      value: stats ? String(stats.pendingOptimizationCount) : '--',
      description: '当前保存在任务中心、可继续优化或编辑的草稿数量。',
      icon: 'optimize',
      tone: 'yellow',
    },
  ]

  return (
    <div className="dashboard-page">
      <section className="page-title-banner page-title-banner--home">
        <div className="page-title-banner__content">
          <span className="page-title-banner__tag">AI SEO WORKFLOW</span>
          <h1>面向企业内容运营人员的一站式内容生产工作流</h1>
          <p>把数据源沉淀、SEO 策略、AI 文章生成、智能改写和导出发布串成一个顺滑的内容运营闭环。</p>
        </div>
        <div className="page-title-banner__actions">
          <a className="button button--primary" href="#article-generator">
            AI文章生成
          </a>
          <a className="button button--secondary" href="#data-sources">
            添加数据源
          </a>
        </div>
      </section>

      <section className="stat-grid">
        {dashboardStats.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </section>

      <div className="dashboard-page__grid">
        <SectionCard
          title="核心流程"
          description="围绕企业知识沉淀到 SEO 文章发布的主要链路，帮助快速理解产品结构。"
        >
          <div className="flow-steps">
            {flowSteps.map((step, index) => (
              <div key={step} className="flow-step">
                <div className="flow-step__meta">
                  <span className="flow-step__index">{String(index + 1).padStart(2, '0')}</span>
                  <span className={`flow-step__icon flow-step__icon--${getFlowTone(index)}`} aria-hidden="true">
                    {renderFlowIcon(index)}
                  </span>
                </div>
                <strong>{step}</strong>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="快捷入口" description="用卡片方式直达核心工作台或待建设模块。">
          <div className="quick-action-grid">
            {quickActions.map((action) => (
              <a
                key={action.title}
                className="quick-action-card"
                href={action.route === 'dashboard' ? '#' : `#${action.route}`}
              >
                <strong>{action.title}</strong>
                <p>{action.description}</p>
                <span>进入模块</span>
              </a>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="最近任务列表"
          description="展示最近 5 条任务及其当前状态，用于体现任务管理和人工介入节点。"
          className="dashboard-page__table"
        >
          <div className="task-table">
            <div className="task-table__head">
              <span>任务名称</span>
              <span>文章类型</span>
              <span>状态</span>
              <span>更新时间</span>
              <span>操作</span>
            </div>
            {recentTasks.map((task) => (
              <div key={task.id} className="task-table__row">
                <strong>{task.name}</strong>
                <span className="table-tag table-tag--purple">{task.articleType}</span>
                <StatusBadge label={task.status} tone={task.statusTone} />
                <span>{task.updatedAt}</span>
                <div className="task-table__actions">
                  <a className="button button--table" href="#article-generator">
                    查看
                  </a>
                  <a
                    className="button button--table"
                    href={task.status === '已完成' ? '#rewrite-center' : '#article-generator'}
                  >
                    {task.status === '已完成' ? '改写' : '继续'}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}

function getFlowTone(index: number) {
  const tones = ['purple', 'green', 'yellow', 'purple', 'green', 'pink'] as const
  return tones[index] ?? 'purple'
}

function renderFlowIcon(index: number) {
  switch (index) {
    case 0:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="5" width="16" height="5" rx="2" />
          <rect x="4" y="14" width="16" height="5" rx="2" />
          <path d="M8 8h.01M8 17h.01" />
        </svg>
      )
    case 1:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M8 4.5h8l3 3V19a2 2 0 0 1-2 2H8a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3Z" />
          <path d="M14.5 4.5v4h4M8.5 12h7M8.5 15.5h5" />
        </svg>
      )
    case 2:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="6" />
          <path d="m20 20-3.5-3.5M11 8.5v5M8.5 11h5" />
        </svg>
      )
    case 3:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 4 9.5 9 4 9.7l4 3.9-.9 5.4 4.9-2.7 4.9 2.7-.9-5.4 4-3.9-5.5-.7L12 4Z" />
        </svg>
      )
    case 4:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m14 4 1.2 3.3L18.5 8.5l-3.3 1.2L14 13l-1.2-3.3L9.5 8.5l3.3-1.2L14 4Z" />
          <path d="m7 13 1.4 3.6L12 18l-3.6 1.4L7 23l-1.4-3.6L2 18l3.6-1.4L7 13Z" />
        </svg>
      )
    case 5:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 19c4-1 8.5-5.5 9.5-9.5L19 5l-2 7 2 2-7 2-2-2-5 5Z" />
          <path d="M13 6h5v5" />
        </svg>
      )
    default:
      return null
  }
}

export default Dashboard
