import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import {
  websiteContentFormatOptions,
  websiteDefaultSaveStateOptions,
  websiteRequestMethodOptions,
  type WebsiteContentFormat,
  type WebsiteDefaultSaveState,
  type WebsiteRequestMethod,
} from '../data/mockData'
import {
  deletePublishQueueItem,
  getPublishQueue,
  updatePublishQueueStatus,
  type PublishQueueItem,
} from '../lib/publishQueue'
import {
  exportFormatOptions,
  getExportFormatLabel,
  getPublishMethodLabel,
  getPublishSettings,
  publishMethodOptions,
  savePublishSettings,
  type ExportFormat,
  type PublishMethod,
} from '../lib/publishSettings'

type ConnectionState = '未测试' | '模拟连接成功' | '配置缺失'
type ToastState = {
  type: 'success' | 'error'
  message: string
}

function getPublishBodyText(record: PublishQueueItem) {
  if (record.fullText.trim()) {
    return record.fullText.trim()
  }

  if (record.previewBody.length) {
    return record.previewBody.join('\n\n').trim()
  }

  return ''
}

function getPublishSummary(record: PublishQueueItem) {
  if (record.summary.trim()) {
    return record.summary.trim()
  }

  const bodyText = getPublishBodyText(record).replace(/\s+/g, ' ').trim()

  if (!bodyText) {
    return '暂无摘要'
  }

  return bodyText.length > 120 ? `${bodyText.slice(0, 120)}...` : bodyText
}

function buildMarkdownContent(record: PublishQueueItem) {
  const keywords = record.keywords.length ? record.keywords.join('、') : '暂无'
  const body = getPublishBodyText(record)

  return `# ${record.title}

- 文章类型：${record.articleType}
- 发布方式：${record.publishMethodLabel}
- 发布路径：${record.publishPath}
- 导出格式：${record.publishMethod === 'export_file' ? record.publishFormatLabel : '不适用'}
- SEO 关键词：${keywords}
- Meta Description：${record.metaDescription || '暂无'}

## 摘要

${getPublishSummary(record)}

## 正文

${body || '暂无正文'}
`
}

function buildExportFile(record: PublishQueueItem): { content: string; extension: string; mimeType: string } {
  const body = getPublishBodyText(record) || '暂无正文'
  const summary = getPublishSummary(record)
  const metaDescription = record.metaDescription || '暂无'

  switch (record.publishFormat) {
    case 'plain_text':
      return {
        content: `标题：${record.title}\n文章类型：${record.articleType}\n发布路径：${record.publishPath}\nMeta Description：${metaDescription}\n\n摘要：\n${summary}\n\n正文：\n${body}\n`,
        extension: 'txt',
        mimeType: 'text/plain;charset=utf-8',
      }
    case 'html':
      return {
        content: `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>${record.title}</title>
    <meta name="description" content="${metaDescription}" />
  </head>
  <body>
    <article>
      <h1>${record.title}</h1>
      <p><strong>文章类型：</strong>${record.articleType}</p>
      <p><strong>发布路径：</strong>${record.publishPath}</p>
      <section>
        <h2>摘要</h2>
        <p>${summary}</p>
      </section>
      <section>
        <h2>正文</h2>
        <pre>${body}</pre>
      </section>
    </article>
  </body>
</html>`,
        extension: 'html',
        mimeType: 'text/html;charset=utf-8',
      }
    case 'markdown':
    default:
      return {
        content: buildMarkdownContent(record),
        extension: 'md',
        mimeType: 'text/markdown;charset=utf-8',
      }
  }
}

function getQueueStatusTone(status: string) {
  if (status === 'simulated_published') return 'green'
  if (status === 'exported') return 'purple'
  if (status === 'prepared') return 'yellow'
  return 'gray'
}

function getQueueStatusLabel(status: string) {
  if (status === 'simulated_published') return '已模拟发布'
  if (status === 'exported') return '已导出'
  if (status === 'prepared') return '已准备'
  return status
}

function ExportSettings() {
  const initialPublishSettings = getPublishSettings()
  const [toast, setToast] = useState<ToastState | null>(null)
  const [defaultPublishMethod, setDefaultPublishMethod] = useState<PublishMethod>(initialPublishSettings.defaultPublishMethod)
  const [defaultExportFormat, setDefaultExportFormat] = useState<ExportFormat>(initialPublishSettings.defaultExportFormat)
  const [defaultPublishPath, setDefaultPublishPath] = useState(initialPublishSettings.defaultPublishPath)
  const [defaultSaveState, setDefaultSaveState] = useState<WebsiteDefaultSaveState>('加入待发布列表')

  const [apiUrl, setApiUrl] = useState('https://api.example.com/articles')
  const [apiToken, setApiToken] = useState('')
  const [apiPublishPath, setApiPublishPath] = useState('/blog/seo-articles')
  const [requestMethod, setRequestMethod] = useState<WebsiteRequestMethod>('POST')
  const [contentFormat, setContentFormat] = useState<WebsiteContentFormat>('JSON')
  const [isMockApiEnabled, setIsMockApiEnabled] = useState(true)
  const [connectionState, setConnectionState] = useState<ConnectionState>('未测试')
  const [pendingItems, setPendingItems] = useState<PublishQueueItem[]>([])
  const [isLoadingQueue, setIsLoadingQueue] = useState(true)
  const [viewRecord, setViewRecord] = useState<PublishQueueItem | null>(null)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ type, message })
    window.setTimeout(() => {
      setToast(null)
    }, 2200)
  }

  const loadPublishQueue = async () => {
    setIsLoadingQueue(true)

    try {
      const rows = await getPublishQueue()
      setPendingItems(rows)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`读取待发布列表失败：${message}`, 'error')
    } finally {
      setIsLoadingQueue(false)
    }
  }

  useEffect(() => {
    void loadPublishQueue()
  }, [])

  useEffect(() => {
    savePublishSettings({
      defaultPublishMethod,
      defaultExportFormat,
      defaultPublishPath,
    })
  }, [defaultExportFormat, defaultPublishMethod, defaultPublishPath])

  const connectionTone = useMemo(() => {
    if (connectionState === '模拟连接成功') return 'green'
    if (connectionState === '配置缺失') return 'yellow'
    return 'gray'
  }, [connectionState])

  const connectionNote = useMemo(() => {
    if (connectionState === '模拟连接成功') {
      return {
        className: 'export-settings-note export-settings-note--success',
        content: '当前为 Demo 模式，已完成模拟连接检查。',
      }
    }

    if (connectionState === '配置缺失') {
      return {
        className: 'export-settings-note export-settings-note--warning',
        content: '请补充官网 API 地址、文章发布路径，并确认已启用模拟 API 对接。',
      }
    }

    return {
      className: 'export-settings-note export-settings-note--pink',
      content: '当前尚未进行连接测试；本页仅用于演示官网对接思路，不会请求真实接口。',
    }
  }, [connectionState])

  const handleSaveConfig = () => {
    showToast('配置已保存，当前为 V1 展示模式，不会保存真实 API Token，也不会请求真实接口。')
  }

  const handleTestConnection = () => {
    const hasRequiredConfig = apiUrl.trim() && apiPublishPath.trim() && isMockApiEnabled
    setConnectionState(hasRequiredConfig ? '模拟连接成功' : '配置缺失')
  }

  const handleCopyContent = async (record: PublishQueueItem) => {
    try {
      await navigator.clipboard.writeText(record.fullText || record.previewBody.join('\n\n'))
      showToast('已复制待发布内容。')
    } catch {
      showToast('复制失败，请检查浏览器剪贴板权限。', 'error')
    }
  }

  const handleExportMarkdown = (record: PublishQueueItem) => {
    const exportFile = buildExportFile(record)
    const blob = new Blob([exportFile.content], { type: exportFile.mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `${record.title.replace(/[\\/:*?"<>|]/g, '-').slice(0, 50) || 'article'}.${exportFile.extension}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    showToast(record.publishMethod === 'export_file' ? '已生成导出文件。' : '已按当前内容生成导出文件。')
  }

  const handleUpdateQueueStatus = async (record: PublishQueueItem, queueStatus: 'exported' | 'simulated_published') => {
    setActionLoadingId(record.id)

    try {
      await updatePublishQueueStatus(record.id, queueStatus, new Date().toISOString())
      await loadPublishQueue()
      showToast(queueStatus === 'exported' ? '已标记为已导出。' : '已完成模拟发布，不会调用真实官网 API。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`更新待发布项失败：${message}`, 'error')
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleRemovePending = async (record: PublishQueueItem) => {
    setActionLoadingId(record.id)

    try {
      await deletePublishQueueItem(record.id)
      await loadPublishQueue()
      showToast('已从待发布列表移除。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`删除待发布项失败：${message}`, 'error')
    } finally {
      setActionLoadingId(null)
    }
  }

  const isExportFileMode = defaultPublishMethod === 'export_file'
  const viewDetailData = useMemo(() => {
    if (!viewRecord) {
      return null
    }

    return {
      title: viewRecord.title.trim() || '未命名文章',
      summary: getPublishSummary(viewRecord),
      metaDescription: viewRecord.metaDescription.trim() || '暂无 Meta Description',
      bodyText: getPublishBodyText(viewRecord) || '暂无正文内容',
    }
  }, [viewRecord])

  return (
    <div className="export-settings-page">
      <section className="page-title-banner">
        <div>
          <span className="page-title-banner__tag">Export Settings</span>
          <h1>官网对接 / 导出设置</h1>
          <p>
            配置内容导出与官网发布参数，管理待发布内容。V1 仅支持模拟连接、复制发布内容和加入待发布列表，不做真实发布。
          </p>
        </div>
        {toast ? (
          <div className={`toast-message ${toast.type === 'error' ? 'toast-message--error' : 'toast-message--success'}`}>
            {toast.message}
          </div>
        ) : null}
      </section>

      <SectionCard
        title="发布方式设置"
        description="配置发布准备的全局默认值；单篇文章的发布路径、发布方式和导出格式会在内容生成记录的发布准备弹窗中再次确认。"
        aside={<StatusBadge label="V1 Demo" tone="yellow" />}
      >
        <div className="publish-method-grid">
          {publishMethodOptions.map((item) => {
            const isActive = defaultPublishMethod === item.value

            return (
              <label
                key={item.value}
                className={`radio-card ${isActive ? 'radio-card--active' : ''}`.trim()}
              >
                <input
                  type="radio"
                  name="defaultPublishMethod"
                  value={item.value}
                  checked={isActive}
                  onChange={() => setDefaultPublishMethod(item.value)}
                />
                <strong>{item.label}</strong>
                <span>{item.description}</span>
              </label>
            )
          })}
        </div>

        <div className="form-grid export-settings-grid">
          <label className="field">
            <span>默认导出格式</span>
            <span className="field__hint">仅在发布方式为“导出文件”时生效。</span>
            <select
              value={defaultExportFormat}
              onChange={(event) => setDefaultExportFormat(event.target.value as ExportFormat)}
              disabled={!isExportFileMode}
            >
              {exportFormatOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>默认保存状态</span>
            <select
              value={defaultSaveState}
              onChange={(event) => setDefaultSaveState(event.target.value as WebsiteDefaultSaveState)}
            >
              {websiteDefaultSaveStateOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field field--full">
            <span>默认发布路径</span>
            <span className="field__hint">
              用于生成单篇文章的推荐发布地址，例如 `/blog/seo-articles`。它不是官网 API 地址。
            </span>
            <input value={defaultPublishPath} onChange={(event) => setDefaultPublishPath(event.target.value)} />
          </label>
        </div>

        <div className="export-settings-note export-settings-note--warning">
          <strong>版本说明</strong>
          <p>
            本页配置的是发布准备的全局默认值；单篇文章的发布路径、发布方式和导出格式会在「内容生成记录 → 发布准备」时确认，并保存到待发布内容列表。
          </p>
        </div>
      </SectionCard>

      <SectionCard
        title="官网 API 配置"
        description="配置官网接收内容的 API 参数。当前为 Demo 模式，仅用于展示对接思路。"
        aside={<StatusBadge label="仅模拟配置" tone="pink" />}
      >
        <div className="form-grid export-settings-grid">
          <label className="field field--full">
            <span>官网 API 地址</span>
            <input
              value={apiUrl}
              placeholder="https://api.example.com/articles"
              onChange={(event) => setApiUrl(event.target.value)}
            />
          </label>
          <label className="field">
            <span>接口访问密钥</span>
            <input
              type="password"
              value={apiToken}
              placeholder="请输入 API Token"
              onChange={(event) => setApiToken(event.target.value)}
            />
          </label>
          <label className="field">
            <span>文章发布路径</span>
            <input
              value={apiPublishPath}
              placeholder="/blog/seo-articles"
              onChange={(event) => setApiPublishPath(event.target.value)}
            />
          </label>
          <label className="field">
            <span>请求方式</span>
            <select
              value={requestMethod}
              onChange={(event) => setRequestMethod(event.target.value as WebsiteRequestMethod)}
            >
              {websiteRequestMethodOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>内容格式</span>
            <select
              value={contentFormat}
              onChange={(event) => setContentFormat(event.target.value as WebsiteContentFormat)}
            >
              {websiteContentFormatOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <div className="field field--full export-settings-switch-field">
            <span>是否启用模拟 API 对接</span>
            <button
              type="button"
              role="switch"
              aria-checked={isMockApiEnabled}
              className={`switch ${isMockApiEnabled ? 'switch--active' : ''}`.trim()}
              onClick={() => setIsMockApiEnabled((current) => !current)}
            >
              <span className="switch__thumb" />
              <span>{isMockApiEnabled ? '开启' : '关闭'}</span>
            </button>
          </div>
        </div>

        <div className="inline-actions">
          <button type="button" className="button button--primary" onClick={handleSaveConfig}>
            保存配置
          </button>
        </div>

        <div className="export-settings-note export-settings-note--pink">
          <strong>Demo 提示</strong>
          <p>当前配置只用于展示官网内容接收字段与参数结构；V1 仅支持导出和发布准备，不会进行真实鉴权，也不会发送网络请求。</p>
        </div>
      </SectionCard>

      <SectionCard
        title="模拟连接测试"
        description="在不请求真实官网 API 的情况下，模拟验证官网对接配置是否完整。"
        aside={<StatusBadge label={connectionState} tone={connectionTone} />}
      >
        <div className="connection-overview">
          <div className="connection-overview__item">
            <span>当前连接状态</span>
            <strong>{connectionState}</strong>
          </div>
          <div className="connection-overview__item">
            <span>当前发布路径</span>
            <strong>{apiPublishPath || defaultPublishPath || '未配置'}</strong>
          </div>
          <div className="connection-overview__item">
            <span>当前默认格式</span>
            <strong>{isExportFileMode ? getExportFormatLabel(defaultExportFormat) : '不适用'}</strong>
          </div>
          <div className="connection-overview__item">
            <span>当前发布方式</span>
            <strong>{getPublishMethodLabel(defaultPublishMethod)}</strong>
          </div>
        </div>

        <div className={connectionNote.className}>
          <strong>检查结果</strong>
          <p>{connectionNote.content}</p>
        </div>

        <div className="inline-actions">
          <button type="button" className="button button--primary" onClick={handleTestConnection}>
            测试连接
          </button>
        </div>
      </SectionCard>

      <SectionCard
        title="待发布内容列表"
        description="展示从内容生成记录中点击“发布准备”并加入列表的内容，支持查看、复制、导出、标记状态和删除。"
        aside={<StatusBadge label={`${pendingItems.length} 条待处理`} tone="yellow" />}
      >
        <div className="export-settings-note export-settings-note--pink">
          <strong>职责边界</strong>
          <p>
            内容生成记录负责正式内容资产管理，包括查看、导出、发布准备；官网对接 / 导出设置负责全局发布配置、模拟连接和待发布内容管理。
          </p>
          <p>V1 链路为：内容生成记录 → 发布准备 → 加入待发布列表 → 官网对接 / 导出设置 → 复制内容 / 模拟发布 / 移除。</p>
        </div>

        {isLoadingQueue ? (
          <div className="task-center-empty">
            <strong>正在加载待发布列表</strong>
            <p>正在从 Supabase 读取 `publish_queue`，请稍候。</p>
          </div>
        ) : pendingItems.length ? (
          <div className="publish-queue-table">
            <div className="publish-queue-table__head">
              <span>内容标题</span>
              <span>文章类型</span>
              <span>发布路径</span>
              <span>发布方式</span>
              <span>导出格式</span>
              <span>状态</span>
              <span>加入时间</span>
              <span>操作</span>
            </div>
            {pendingItems.map((record) => (
              <div key={record.id} className="publish-queue-table__row">
                <strong>{record.title}</strong>
                <span className="table-tag table-tag--purple">{record.articleType}</span>
                <span>{record.publishPath}</span>
                <span>{record.publishMethodLabel}</span>
                <span>{record.publishMethod === 'export_file' ? record.publishFormatLabel : '—'}</span>
                <StatusBadge label={getQueueStatusLabel(record.queueStatus)} tone={getQueueStatusTone(record.queueStatus)} />
                <span>{record.queuedAt}</span>
                <div className="task-center-table__actions">
                  <button type="button" className="button button--table" onClick={() => setViewRecord(record)}>
                    查看
                  </button>
                  <button type="button" className="button button--table" onClick={() => void handleCopyContent(record)}>
                    复制内容
                  </button>
                  <button type="button" className="button button--table" onClick={() => handleExportMarkdown(record)}>
                    导出内容
                  </button>
                  <button
                    type="button"
                    className="button button--table"
                    onClick={() =>
                      void handleUpdateQueueStatus(record, record.publishMethod === 'mock_api' ? 'simulated_published' : 'exported')
                    }
                    disabled={actionLoadingId === record.id}
                  >
                    {record.publishMethod === 'mock_api' ? '模拟发布' : '标记已导出'}
                  </button>
                  <button
                    type="button"
                    className="button button--table button--danger"
                    onClick={() => void handleRemovePending(record)}
                    disabled={actionLoadingId === record.id}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="task-center-empty">
            <strong>待发布列表为空</strong>
            <p>当前没有待处理内容。可以先去内容生成记录中完成发布准备，再加入待发布列表。</p>
          </div>
        )}
      </SectionCard>

      {viewRecord ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setViewRecord(null)}>
          <div
            className="modal-card modal-card--wide modal-card--content-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-queue-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="publish-queue-detail-title">内容详情</h2>
              </div>
            </div>
            <div className="record-detail record-detail--content">
              <div className="record-detail__item">
                <span className="record-detail__label">文章标题</span>
                <div className="record-detail__text">{viewDetailData?.title || '未命名文章'}</div>
              </div>
              <div className="record-detail__item">
                <span className="record-detail__label">文章摘要</span>
                <div className="record-detail__text">{viewDetailData?.summary || '暂无摘要'}</div>
              </div>
              <div className="record-detail__item">
                <span className="record-detail__label">Meta Description</span>
                <div className="record-detail__text">{viewDetailData?.metaDescription || '暂无 Meta Description'}</div>
              </div>
              <div className="record-detail__item">
                <span className="record-detail__label">正文预览</span>
                <div className="record-detail__body">{viewDetailData?.bodyText || '暂无正文内容'}</div>
              </div>
            </div>
            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setViewRecord(null)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default ExportSettings
