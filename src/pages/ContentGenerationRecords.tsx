import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import { articleTypeOptions, contentRecordTimeRangeOptions } from '../data/mockData'
import {
  deleteGeneratedArticle,
  getGeneratedArticles,
  type GeneratedArticleListItem,
} from '../lib/generatedArticles'
import { cleanGeneratedContent, cleanGeneratedText } from '../lib/contentFormatters'
import { addToPublishQueue } from '../lib/publishQueue'
import {
  exportFormatOptions,
  getExportFormatLabel,
  getPublishMethodLabel,
  getPublishSettings,
  publishMethodOptions,
  type ExportFormat,
  type PublishMethod,
} from '../lib/publishSettings'

type TimeRangeFilter = '全部时间' | '今天' | '近7天' | '近30天'

type ToastState = {
  type: 'success' | 'error'
  message: string
}

const MOCK_NOW = new Date('2026-05-29T23:59:59')

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function getStringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function pickFirstString(source: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = getStringValue(source[key])
    if (value) {
      return value
    }
  }

  return ''
}

function extractBodyText(record: GeneratedArticleListItem): string {
  const source = record as unknown as Record<string, unknown>
  const contentSnapshot = isRecord(source.contentSnapshot) ? source.contentSnapshot : {}
  const directBody = pickFirstString(source, ['content', 'body', 'markdown', 'generated_content', 'raw_content'])
  const snapshotBody = pickFirstString(contentSnapshot, ['content', 'body', 'markdown', 'generated_content', 'raw_content'])

  if (directBody) {
    return cleanGeneratedContent(directBody)
  }

  if (record.fullText.trim()) {
    return cleanGeneratedContent(record.fullText.trim())
  }

  if (snapshotBody) {
    return cleanGeneratedContent(snapshotBody)
  }

  if (record.previewBody.length > 0) {
    return cleanGeneratedContent(record.previewBody.join('\n\n').trim())
  }

  return ''
}

function extractDetailTitle(record: GeneratedArticleListItem): string {
  const source = record as unknown as Record<string, unknown>
  const contentSnapshot = isRecord(source.contentSnapshot) ? source.contentSnapshot : {}

  return (
    pickFirstString(source, ['title', 'article_title', 'seo_title']) ||
    pickFirstString(contentSnapshot, ['title', 'article_title', 'seo_title']) ||
    record.title.trim() ||
    record.titleTag.trim() ||
    '未命名文章'
  )
}

function extractDetailMetaDescription(record: GeneratedArticleListItem): string {
  const source = record as unknown as Record<string, unknown>
  const contentSnapshot = isRecord(source.contentSnapshot) ? source.contentSnapshot : {}

  return (
    cleanGeneratedText(pickFirstString(source, ['meta_description', 'metaDescription', 'seo_meta_description'])) ||
    cleanGeneratedText(pickFirstString(contentSnapshot, ['meta_description', 'metaDescription', 'seo_meta_description'])) ||
    cleanGeneratedText(record.metaDescription.trim()) ||
    '暂无 Meta Description'
  )
}

function extractDetailSummary(record: GeneratedArticleListItem, bodyText: string): string {
  const source = record as unknown as Record<string, unknown>
  const contentSnapshot = isRecord(source.contentSnapshot) ? source.contentSnapshot : {}
  const explicitSummary =
    cleanGeneratedText(pickFirstString(source, ['summary', 'article_summary', 'excerpt'])) ||
    cleanGeneratedText(pickFirstString(contentSnapshot, ['summary', 'article_summary', 'excerpt'])) ||
    cleanGeneratedText(record.summary.trim())

  if (explicitSummary) {
    return explicitSummary
  }

  const normalizedBody = bodyText.replace(/\s+/g, ' ').trim()

  if (!normalizedBody) {
    return '暂无摘要'
  }

  return normalizedBody.length > 120 ? `${normalizedBody.slice(0, 120)}...` : normalizedBody
}

function parseSavedAt(value: string) {
  return new Date(value.replace(' ', 'T'))
}

function ContentGenerationRecords() {
  const [records, setRecords] = useState<GeneratedArticleListItem[]>([])
  const [keyword, setKeyword] = useState('')
  const [articleType, setArticleType] = useState('全部文章类型')
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('全部时间')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [detailRecord, setDetailRecord] = useState<GeneratedArticleListItem | null>(null)
  const [publishRecord, setPublishRecord] = useState<GeneratedArticleListItem | null>(null)
  const [publishMethod, setPublishMethod] = useState<PublishMethod>('manual_copy')
  const [publishFormat, setPublishFormat] = useState<ExportFormat>('markdown')
  const [publishPath, setPublishPath] = useState('/blog/article')
  const [isSubmittingPublishQueue, setIsSubmittingPublishQueue] = useState(false)
  const [deleteRecord, setDeleteRecord] = useState<GeneratedArticleListItem | null>(null)

  const loadGeneratedArticles = async () => {
    setIsLoading(true)

    try {
      const rows = await getGeneratedArticles()
      setRecords(rows)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showErrorToast(`读取内容记录失败：${message}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadGeneratedArticles()
  }, [])

  const showToast = (message: string) => {
    setToast({ type: 'success', message })
    window.setTimeout(() => {
      setToast(null)
    }, 2200)
  }

  const showErrorToast = (message: string) => {
    setToast({ type: 'error', message })
    window.setTimeout(() => {
      setToast(null)
    }, 2200)
  }

  const filteredRecords = useMemo(() => {
    return [...records]
      .sort((left, right) => right.savedAt.localeCompare(left.savedAt))
      .filter((record) => {
        const normalizedKeyword = keyword.trim().toLowerCase()
        const matchesKeyword =
          !normalizedKeyword ||
          record.title.toLowerCase().includes(normalizedKeyword) ||
          record.keywords.some((item) => item.toLowerCase().includes(normalizedKeyword))

        const matchesArticleType = articleType === '全部文章类型' || record.articleType === articleType

        const matchesTimeRange =
          timeRange === '全部时间' ||
          (timeRange === '今天' && record.savedAt.startsWith('2026-05-29')) ||
          (timeRange === '近7天' && (MOCK_NOW.getTime() - parseSavedAt(record.savedAt).getTime()) / 86400000 <= 7) ||
          (timeRange === '近30天' && (MOCK_NOW.getTime() - parseSavedAt(record.savedAt).getTime()) / 86400000 <= 30)

        return matchesKeyword && matchesArticleType && matchesTimeRange
      })
  }, [articleType, keyword, records, timeRange])

  const resetFilters = () => {
    setKeyword('')
    setArticleType('全部文章类型')
    setTimeRange('全部时间')
  }

  const confirmDelete = async () => {
    if (!deleteRecord) return

    try {
      await deleteGeneratedArticle(deleteRecord.id)
      setDeleteRecord(null)
      await loadGeneratedArticles()
      showToast('已删除内容记录')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showErrorToast(`删除内容记录失败：${message}`)
    }
  }

  const handleAddToPublishQueue = async () => {
    if (!publishRecord) {
      return
    }

    setIsSubmittingPublishQueue(true)

    try {
      const { wasCreated } = await addToPublishQueue({
        articleId: publishRecord.id,
        title: publishRecord.title,
        articleType: publishRecord.articleType,
        publishFormat,
        publishPath,
        publishMethod,
        queueStatus: 'prepared',
        exportConfigSnapshot: {
          sourcePage: 'content-records',
          exportFormat: publishMethod === 'export_file' ? publishFormat : null,
          publishMethod,
          publishPath,
        },
        publishPayload: {
          articleId: publishRecord.id,
          title: publishRecord.title,
          articleType: publishRecord.articleType,
          titleTag: publishRecord.titleTag,
          metaDescription: cleanGeneratedText(publishRecord.metaDescription),
          summary: cleanGeneratedText(publishRecord.summary),
          keywords: publishRecord.keywords,
          previewBody: cleanGeneratedContent(publishRecord.previewBody.join('\n\n'))
            .split(/\n{2,}/)
            .map((item) => item.trim())
            .filter(Boolean),
          fullText: cleanGeneratedContent(publishRecord.fullText),
          content: cleanGeneratedContent(publishRecord.fullText),
        },
        note: 'V1 仅加入发布准备列表，不做真实官网发布。',
      })

      setPublishRecord(null)
      showToast(
        wasCreated
          ? '已加入发布准备列表，可在官网对接 / 导出设置中继续处理。'
          : '该发布配置已在待发布列表中。',
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showErrorToast(`加入发布准备失败：${message}`)
    } finally {
      setIsSubmittingPublishQueue(false)
    }
  }

  const detailViewData = useMemo(() => {
    if (!detailRecord) {
      return null
    }

    const bodyText = extractBodyText(detailRecord)

    return {
      title: extractDetailTitle(detailRecord),
      summary: extractDetailSummary(detailRecord, bodyText),
      metaDescription: extractDetailMetaDescription(detailRecord),
      bodyText: bodyText || '暂无正文内容',
    }
  }, [detailRecord])

  return (
    <>
      <div className="content-records-page">
        <section className="page-title-banner">
          <div>
            <span className="page-title-banner__tag">Content Records</span>
            <h1>内容生成记录</h1>
            <p>查看和管理正式保存的 SEO 内容资产，支持搜索、筛选、查看、导出和发布准备。</p>
          </div>
          {toast ? (
            <div className={`toast-message ${toast.type === 'error' ? 'toast-message--error' : 'toast-message--success'}`}>
              {toast.message}
            </div>
          ) : null}
        </section>

        <SectionCard title="筛选内容" description="按标题、关键词、文章类型和时间范围快速定位正式保存的内容资产。">
          <div className="content-records-filters">
            <label className="field">
              <span>搜索内容</span>
              <input
                value={keyword}
                placeholder="搜索文章标题或关键词"
                onChange={(event) => setKeyword(event.target.value)}
              />
            </label>
            <label className="field">
              <span>文章类型</span>
              <select value={articleType} onChange={(event) => setArticleType(event.target.value)}>
                <option value="全部文章类型">全部文章类型</option>
                {articleTypeOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>时间范围</span>
              <select value={timeRange} onChange={(event) => setTimeRange(event.target.value as TimeRangeFilter)}>
                {contentRecordTimeRangeOptions.map((item) => (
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

        <SectionCard title="内容列表" description="这里只展示正式保存的内容资产，不包含草稿、改写草稿或任务模板。">
          {isLoading ? (
            <div className="task-center-empty">
              <strong>正在加载内容记录</strong>
              <p>正在从 Supabase 读取正式保存文章，请稍候。</p>
            </div>
          ) : filteredRecords.length ? (
            <div className="content-records-table">
              <div className="content-records-table__head">
                <span>文章标题</span>
                <span>文章类型</span>
                <span>SEO关键词</span>
                <span>保存时间</span>
                <span>操作</span>
              </div>
              {filteredRecords.map((record) => (
                <div key={record.id} className="content-records-table__row">
                  <strong>{record.title}</strong>
                  <span className="table-tag table-tag--purple">{record.articleType}</span>
                  <div className="content-records-keywords">
                    {record.keywords.slice(0, 2).map((item) => (
                      <span key={item} className="keyword-tag">
                        {item}
                      </span>
                    ))}
                  </div>
                  <span>{record.savedAt}</span>
                  <div className="task-center-table__actions">
                    <button type="button" className="button button--table" onClick={() => setDetailRecord(record)}>
                      查看
                    </button>
                    <button
                      type="button"
                      className="button button--table"
                      onClick={() => showToast('已模拟导出内容。')}
                    >
                      导出
                    </button>
                    <button
                      type="button"
                      className="button button--table"
                      onClick={() => {
                        const publishSettings = getPublishSettings()
                        setPublishRecord(record)
                        setPublishMethod(publishSettings.defaultPublishMethod)
                        setPublishFormat(publishSettings.defaultExportFormat)
                        setPublishPath(publishSettings.defaultPublishPath)
                      }}
                    >
                      发布准备
                    </button>
                    <button type="button" className="button button--table button--danger" onClick={() => setDeleteRecord(record)}>
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="task-center-empty">
              <strong>暂无正式保存文章</strong>
              <p>当前没有匹配的内容生成记录，可以先去 AI文章生成 页面执行正式保存文章。</p>
            </div>
          )}
        </SectionCard>
      </div>

      {detailRecord ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setDetailRecord(null)}>
          <div
            className="modal-card modal-card--wide modal-card--content-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="content-record-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="content-record-detail-title">内容详情</h2>
              </div>
            </div>
            <div className="record-detail record-detail--content">
              <div className="record-detail__item">
                <span className="record-detail__label">文章标题</span>
                <div className="record-detail__text">{detailViewData?.title || '未命名文章'}</div>
              </div>
              <div className="record-detail__item">
                <span className="record-detail__label">文章摘要</span>
                <div className="record-detail__text">{detailViewData?.summary || '暂无摘要'}</div>
              </div>
              <div className="record-detail__item">
                <span className="record-detail__label">Meta Description</span>
                <div className="record-detail__text">{detailViewData?.metaDescription || '暂无 Meta Description'}</div>
              </div>
              <div className="record-detail__item">
                <span className="record-detail__label">正文预览</span>
                <div className="record-detail__body">{detailViewData?.bodyText || '暂无正文内容'}</div>
              </div>
            </div>
            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setDetailRecord(null)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {publishRecord ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setPublishRecord(null)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-prep-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="publish-prep-title">发布准备</h2>
                <p>V1 不会真实发布到官网，只会将当前文章加入发布准备列表。</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field field--full">
                <span>文章标题</span>
                <input value={publishRecord.title} readOnly />
              </label>
              <label className="field">
                <span>文章类型</span>
                <input value={publishRecord.articleType} readOnly />
              </label>
              <label className="field">
                <span>主要 SEO 关键词</span>
                <input value={publishRecord.keywords.slice(0, 2).join('、') || '暂无关键词'} readOnly />
              </label>
              <label className="field">
                <span>发布方式</span>
                <select value={publishMethod} onChange={(event) => setPublishMethod(event.target.value as PublishMethod)}>
                  {publishMethodOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>导出格式</span>
                <span className="field__hint">仅当发布方式为“导出文件”时生效。</span>
                <select
                  value={publishFormat}
                  onChange={(event) => setPublishFormat(event.target.value as ExportFormat)}
                  disabled={publishMethod !== 'export_file'}
                >
                  {exportFormatOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field--full">
                <span>发布路径</span>
                <input value={publishPath} onChange={(event) => setPublishPath(event.target.value)} />
              </label>
              <div className="export-settings-note export-settings-note--warning field--full">
                <strong>V1 说明</strong>
                <p>
                  当前仅加入发布准备列表，不会调用真实官网 API，也不会自动发布到外部 CMS。默认值来自官网对接 / 导出设置的全局发布设置。
                </p>
              </div>
              <div className="record-detail field--full">
                <div className="record-detail__item">
                  <span>当前发布方式</span>
                  <strong>{getPublishMethodLabel(publishMethod)}</strong>
                </div>
                <div className="record-detail__item">
                  <span>当前导出格式</span>
                  <strong>{publishMethod === 'export_file' ? getExportFormatLabel(publishFormat) : '不适用'}</strong>
                </div>
              </div>
            </div>
            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setPublishRecord(null)}>
                取消
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleAddToPublishQueue()}
                disabled={isSubmittingPublishQueue}
              >
                {isSubmittingPublishQueue ? '加入中...' : '加入发布准备'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteRecord ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setDeleteRecord(null)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-record-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="delete-record-title">删除内容记录</h2>
                <p>确定要删除这篇内容记录吗？</p>
              </div>
            </div>
            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setDeleteRecord(null)}>
                取消
              </button>
              <button type="button" className="button button--danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default ContentGenerationRecords
