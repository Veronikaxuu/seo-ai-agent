import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import { articleTypeOptions } from '../data/mockData'
import {
  getArticleDraftDetail,
  deleteArticleDraft,
  getArticleTaskTemplateDetail,
  deleteArticleTaskTemplate,
  getArticleDrafts,
  getArticleTaskTemplates,
  type ArticleDraftDetail,
  type ArticleTaskTemplateDetail,
  type TaskCenterListItem,
} from '../lib/articleGeneration'
import { saveEditingDraft, saveEditingTemplate } from '../lib/articleWorkspace'

type TaskTypeFilter = '全部任务类型' | '文章草稿' | '模版草稿'

type ToastState = {
  type: 'success' | 'error'
  message: string
}

type PageTaskItem = Omit<TaskCenterListItem, 'taskType'> & {
  taskType: '文章草稿' | '模版草稿'
}

type TaskDetailState =
  | {
      task: PageTaskItem
      kind: 'draft'
      detail: ArticleDraftDetail
    }
  | {
      task: PageTaskItem
      kind: 'template'
      detail: ArticleTaskTemplateDetail
    }

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function getStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.map((item) => String(item ?? '').trim()).filter(Boolean)
}

function readDraftMode(detail: ArticleDraftDetail): 'optimize' | 'repurpose' | null {
  const settingsSnapshot = isRecord(detail.settingsSnapshot) ? detail.settingsSnapshot : {}
  const contentSnapshot = isRecord(detail.contentSnapshot) ? detail.contentSnapshot : {}
  const mode = settingsSnapshot.mode ?? contentSnapshot.mode

  return mode === 'optimize' || mode === 'repurpose' ? mode : null
}

function getDraftKeywords(detail: ArticleDraftDetail): string[] {
  const contentSnapshot = isRecord(detail.contentSnapshot) ? detail.contentSnapshot : {}
  const keywordGroups = isRecord(contentSnapshot.keywordGroups) ? contentSnapshot.keywordGroups : {}
  const primaryKeywords = getStringArray(keywordGroups.primaryKeywords)
  const secondaryKeywords = getStringArray(keywordGroups.secondaryKeywords)
  const allKeywords = getStringArray(contentSnapshot.allKeywords)

  return [...new Set([...primaryKeywords, ...secondaryKeywords, ...allKeywords])].filter(Boolean)
}

function getDraftKeywordGroups(detail: ArticleDraftDetail) {
  const contentSnapshot = isRecord(detail.contentSnapshot) ? detail.contentSnapshot : {}
  const keywordGroups = isRecord(contentSnapshot.keywordGroups) ? contentSnapshot.keywordGroups : {}

  const primaryKeywords = [
    ...getStringArray(contentSnapshot.primaryKeywords),
    ...getStringArray(keywordGroups.primaryKeywords),
  ].filter(Boolean)
  const secondaryKeywords = [
    ...getStringArray(contentSnapshot.secondaryKeywords),
    ...getStringArray(keywordGroups.secondaryKeywords),
  ].filter(Boolean)
  const semanticKeywords = getStringArray(keywordGroups.semanticKeywords)
  const longTailKeywords = getStringArray(keywordGroups.longTailKeywords)

  return {
    primaryKeywords: [...new Set(primaryKeywords)],
    secondaryKeywords: [...new Set(secondaryKeywords)],
    semanticKeywords: [...new Set(semanticKeywords)],
    longTailKeywords: [...new Set(longTailKeywords)],
  }
}

function getDraftSourceInfo(detail: ArticleDraftDetail): string[] {
  const settingsSnapshot = isRecord(detail.settingsSnapshot) ? detail.settingsSnapshot : {}
  const sourceCategories = getStringArray(settingsSnapshot.sourceCategories)
  const selectedFiles = getStringArray(settingsSnapshot.selectedFiles)
  const sourceArticleTitle =
    typeof settingsSnapshot.sourceArticleTitle === 'string' ? settingsSnapshot.sourceArticleTitle : null

  return [...sourceCategories, ...selectedFiles, ...(sourceArticleTitle ? [sourceArticleTitle] : [])]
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
  const [detailState, setDetailState] = useState<TaskDetailState | null>(null)
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null)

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

  const loadTaskDetail = async (task: PageTaskItem): Promise<TaskDetailState> => {
    if (task.sourceTable === 'article_task_templates') {
      const detail = await getArticleTaskTemplateDetail(task.id)
      return { task, kind: 'template', detail }
    }

    const detail = await getArticleDraftDetail(task.id)
    return { task, kind: 'draft', detail }
  }

  const handleView = async (task: PageTaskItem) => {
    setDetailLoadingId(task.id)

    try {
      const detail = await loadTaskDetail(task)
      setDetailState(detail)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`读取任务详情失败：${message}`, 'error')
    } finally {
      setDetailLoadingId(null)
    }
  }

  const navigateToEditingRoute = async (task: PageTaskItem) => {
    setDetailLoadingId(task.id)

    try {
      const detail = detailState?.task.id === task.id ? detailState : await loadTaskDetail(task)

      if (detail.kind === 'template') {
        saveEditingTemplate({
          type: 'template',
          route: 'article-generator',
          template: detail.detail,
        })
        window.location.hash = 'article-generator'
        return
      }

      const draftMode = readDraftMode(detail.detail)
      const keywordGroups = getDraftKeywordGroups(detail.detail)

      saveEditingDraft({
        type: 'draft',
        route: 'rewrite-center',
        from: 'task_center',
        draft: detail.detail,
        recovery: {
          id: detail.detail.id,
          title: detail.detail.title,
          content: detail.detail.fullText || detail.detail.previewBody.join('\n\n'),
          article_type: detail.detail.articleType,
          seo_title: detail.detail.titleTag,
          meta_description: detail.detail.metaDescription,
          primary_keywords: keywordGroups.primaryKeywords,
          secondary_keywords: keywordGroups.secondaryKeywords,
          semantic_keywords: keywordGroups.semanticKeywords,
          long_tail_keywords: keywordGroups.longTailKeywords,
          mode: draftMode,
          from: 'task_center',
        },
      })

      window.location.hash = 'rewrite-center'
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`进入编辑流程失败：${message}`, 'error')
    } finally {
      setDetailLoadingId(null)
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
                  <button
                    type="button"
                    className="button button--table"
                    onClick={() => void handleView(task)}
                    disabled={detailLoadingId === task.id}
                  >
                    {detailLoadingId === task.id ? '读取中...' : '查看'}
                  </button>
                  <button
                    type="button"
                    className="button button--table"
                    onClick={() => void navigateToEditingRoute(task)}
                    disabled={detailLoadingId === task.id}
                  >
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

      {detailState ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setDetailState(null)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="task-detail-title">{detailState.kind === 'draft' ? '文章草稿详情' : '模版草稿详情'}</h2>
                <p>查看任务保存内容，并可直接继续编辑当前草稿或模板。</p>
              </div>
            </div>

            {detailState.kind === 'draft' ? (
              <div className="control-stack">
                <div className="inline-note">
                  <strong>{detailState.detail.title}</strong>
                  <p>文章类型：{detailState.detail.articleType || '—'} · 保存时间：{detailState.detail.savedAt}</p>
                </div>
                <div className="form-grid">
                  <label className="field field--full">
                    <span>Title / SEO Title</span>
                    <textarea rows={2} readOnly value={detailState.detail.titleTag} />
                  </label>
                  <label className="field field--full">
                    <span>Meta Description</span>
                    <textarea rows={3} readOnly value={detailState.detail.metaDescription || detailState.detail.summary} />
                  </label>
                  <label className="field field--full">
                    <span>正文摘要 / 全文</span>
                    <textarea rows={8} readOnly value={detailState.detail.fullText || detailState.detail.previewBody.join('\n\n')} />
                  </label>
                  <label className="field field--full">
                    <span>关键词信息</span>
                    <textarea rows={2} readOnly value={getDraftKeywords(detailState.detail).join('、') || '暂无关键词'} />
                  </label>
                  <label className="field field--full">
                    <span>来源信息</span>
                    <textarea rows={2} readOnly value={getDraftSourceInfo(detailState.detail).join('、') || '暂无来源信息'} />
                  </label>
                </div>
              </div>
            ) : (
              <div className="control-stack">
                <div className="inline-note">
                  <strong>{detailState.detail.templateName}</strong>
                  <p>文章类型：{detailState.detail.articleType || '—'} · 保存时间：{detailState.detail.savedAt}</p>
                </div>
                <div className="form-grid">
                  <label className="field field--full">
                    <span>知识来源配置</span>
                    <textarea rows={2} readOnly value={detailState.detail.selectedSourceCategories.join('、') || '暂无知识来源配置'} />
                  </label>
                  <label className="field">
                    <span>文章长度</span>
                    <input
                      readOnly
                      value={isRecord(detailState.detail.formSnapshot.articleConfig) ? String(detailState.detail.formSnapshot.articleConfig.articleLength ?? '—') : '—'}
                    />
                  </label>
                  <label className="field">
                    <span>文章风格</span>
                    <input
                      readOnly
                      value={isRecord(detailState.detail.formSnapshot.articleConfig) ? String(detailState.detail.formSnapshot.articleConfig.style ?? '—') : '—'}
                    />
                  </label>
                  <label className="field field--full">
                    <span>关键词配置</span>
                    <textarea
                      rows={3}
                      readOnly
                      value={
                        isRecord(detailState.detail.formSnapshot.seoConfig)
                          ? [
                              `主关键词：${getStringArray(detailState.detail.formSnapshot.seoConfig.primaryKeywords).join('、') || '—'}`,
                              `次关键词：${getStringArray(detailState.detail.formSnapshot.seoConfig.secondaryKeywords).join('、') || '—'}`,
                              `语义词：${getStringArray(detailState.detail.formSnapshot.seoConfig.semanticKeywords).join('、') || '—'}`,
                              `长尾词：${getStringArray(detailState.detail.formSnapshot.seoConfig.longTailKeywords).join('、') || '—'}`,
                            ].join('\n')
                          : '暂无关键词配置'
                      }
                    />
                  </label>
                  <label className="field field--full">
                    <span>Brief 配置</span>
                    <textarea
                      rows={6}
                      readOnly
                      value={
                        isRecord(detailState.detail.formSnapshot.briefConfig)
                          ? [
                              `对象类型：${String(detailState.detail.formSnapshot.briefConfig.objectType ?? '—')}`,
                              `对象名称：${String(detailState.detail.formSnapshot.briefConfig.objectName ?? '—')}`,
                              `文章主题：${String(detailState.detail.formSnapshot.briefConfig.articleTopic ?? '—')}`,
                              `目标受众：${String(detailState.detail.formSnapshot.briefConfig.audience ?? '—')}`,
                              `内容 Brief：${String(detailState.detail.formSnapshot.briefConfig.contentBrief ?? '—')}`,
                            ].join('\n')
                          : detailState.detail.notes || '暂无 Brief 配置'
                      }
                    />
                  </label>
                </div>
              </div>
            )}

            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setDetailState(null)}>
                关闭
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void navigateToEditingRoute(detailState.task)}
                disabled={detailLoadingId === detailState.task.id}
              >
                {detailLoadingId === detailState.task.id ? '处理中...' : '继续编辑'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default TaskCenter
