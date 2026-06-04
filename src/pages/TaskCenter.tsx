import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { articleTypeOptions } from '../data/mockData'
import {
  deleteArticleDraft,
  deleteArticleTaskTemplate,
  getArticleDrafts,
  getArticleTaskTemplates,
  type TaskCenterListItem,
} from '../lib/articleGeneration'

type TaskTypeFilter = '全部任务类型' | '文章草稿' | '模版草稿'

type ToastState = {
  type: 'success' | 'error'
  message: string
}

type PageTaskItem = Omit<TaskCenterListItem, 'taskType'> & {
  taskType: '文章草稿' | '模版草稿'
}

const taskTypeOptions = [
  { label: '全部任务类型', value: '全部任务类型' },
  { label: '文章草稿', value: '文章草稿' },
  { label: '模版草稿', value: '模版草稿' },
] as const

function TaskCenter() {
  const [keyword, setKeyword] = useState('')
  const [taskType, setTaskType] = useState<TaskTypeFilter>('全部任务类型')
  const [articleType, setArticleType] = useState('')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [tasks, setTasks] = useState<PageTaskItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const isArticleTypeEnabled = taskType === '文章草稿'

  const loadTasks = async () => {
    setIsLoading(true)

    try {
      const [templates, drafts] = await Promise.all([getArticleTaskTemplates(), getArticleDrafts()])
      const mergedTasks: PageTaskItem[] = [...templates, ...drafts]
        .map((task): PageTaskItem => ({
          ...task,
          taskType: task.taskType === '模板草稿' ? '模版草稿' : task.taskType,
        }))
        .sort((left, right) => right.savedAt.localeCompare(left.savedAt))

      setTasks(mergedTasks)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setToast({ type: 'error', message: `读取任务列表失败：${message}` })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadTasks()
  }, [])

  const filteredTasks = useMemo(() => {
    const sortedTasks = [...tasks].sort((left, right) => right.savedAt.localeCompare(left.savedAt))

    return sortedTasks.filter((task) => {
      const matchesKeyword = !keyword.trim() || task.name.toLowerCase().includes(keyword.trim().toLowerCase())
      const matchesTaskType = taskType === '全部任务类型' || task.taskType === taskType
      const matchesArticleType = !articleType || (task.taskType === '文章草稿' && task.articleType === articleType)

      return matchesKeyword && matchesTaskType && matchesArticleType
    })
  }, [articleType, keyword, taskType, tasks])

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ type, message })
  }

  const resetFilters = () => {
    setKeyword('')
    setTaskType('全部任务类型')
    setArticleType('')
  }

  const handleDelete = async (task: PageTaskItem) => {
    const confirmed = window.confirm(`确认删除「${task.name}」吗？`)

    if (!confirmed) {
      return
    }

    setDeletingId(task.id)

    try {
      if (task.sourceTable === 'article_task_templates') {
        await deleteArticleTaskTemplate(task.id)
      } else {
        await deleteArticleDraft(task.id)
      }

      await loadTasks()
      showToast('已删除该任务')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`删除任务失败：${message}`, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="task-center-page">
      <section className="page-title-banner">
        <div>
          <span className="page-title-banner__tag">Task Center</span>
          <h1>任务中心</h1>
          <p>管理文章草稿和任务模板，支持搜索、筛选和继续编辑。</p>
        </div>
        {toast ? (
          <div className={`toast-message ${toast.type === 'error' ? 'toast-message--error' : 'toast-message--success'}`}>
            {toast.message}
          </div>
        ) : null}
      </section>

      <SectionCard title="筛选任务" description="按任务名称、任务类型和文章类型快速定位需要继续处理的草稿或模板。">
        <div className="task-center-filters">
          <label className="field">
            <span>搜索任务名称</span>
            <input value={keyword} placeholder="搜索任务名称" onChange={(event) => setKeyword(event.target.value)} />
          </label>
          <label className="field">
            <span>任务类型</span>
            <select
              value={taskType}
              onChange={(event) => {
                const nextTaskType = event.target.value as TaskTypeFilter
                setTaskType(nextTaskType)
                if (nextTaskType !== '文章草稿') {
                  setArticleType('')
                }
              }}
            >
              {taskTypeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>文章类型</span>
            <select
              value={articleType}
              disabled={!isArticleTypeEnabled}
              onChange={(event) => setArticleType(event.target.value)}
            >
              <option value="">{isArticleTypeEnabled ? '全部文章类型' : '仅文章草稿可筛选'}</option>
              {articleTypeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <div className="task-center-filters__action">
            <button type="button" className="button button--secondary" onClick={resetFilters}>
              清除筛选
            </button>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="任务列表" description="默认按保存时间从新到旧展示，支持查看、继续编辑和删除。">
        {isLoading ? (
          <div className="task-center-empty">
            <strong>正在加载任务列表</strong>
            <p>正在从 Supabase 读取任务模板和文章草稿，请稍候。</p>
          </div>
        ) : filteredTasks.length ? (
          <div className="task-center-table">
            <div className="task-center-table__head">
              <span>任务名称</span>
              <span>任务类型</span>
              <span>文章类型</span>
              <span>保存时间</span>
              <span>操作</span>
            </div>
            {filteredTasks.map((task) => (
              <div key={task.id} className="task-center-table__row">
                <strong>{task.name}</strong>
                <StatusBadge label={task.taskType} tone={task.taskType === '文章草稿' ? 'purple' : 'yellow'} />
                {task.articleType ? <span className="table-tag table-tag--purple">{task.articleType}</span> : <span>—</span>}
                <span>{task.savedAt}</span>
                <div className="task-center-table__actions">
                  <button type="button" className="button button--table" onClick={() => showToast('查看任务详情')}>
                    查看
                  </button>
                  <button type="button" className="button button--table" onClick={() => showToast('进入编辑流程')}>
                    继续编辑
                  </button>
                  <button
                    type="button"
                    className="button button--table button--danger"
                    onClick={() => void handleDelete(task)}
                    disabled={deletingId === task.id}
                  >
                    {deletingId === task.id ? '删除中...' : '删除'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="task-center-empty">
            <strong>暂无任务数据</strong>
            <p>当前没有匹配的文章草稿或模版草稿，可以先去 AI文章生成 页面保存任务模板或草稿。</p>
          </div>
        )}
      </SectionCard>
    </div>
  )
}

export default TaskCenter
