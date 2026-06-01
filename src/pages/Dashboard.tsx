import SectionCard from '../components/SectionCard'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { dashboardStats, flowSteps, quickActions, recentTasks } from '../data/mockData'

function Dashboard() {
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
                <span className="flow-step__index">{String(index + 1).padStart(2, '0')}</span>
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

export default Dashboard
