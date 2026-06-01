import { useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import {
  pendingPublishRecords,
  websiteContentFormatOptions,
  websiteDefaultSaveStateOptions,
  websiteExportFormatOptions,
  websitePublishMethodOptions,
  websiteRequestMethodOptions,
  type PendingPublishRecord,
  type WebsiteContentFormat,
  type WebsiteDefaultSaveState,
  type WebsitePublishMethod,
  type WebsiteRequestMethod,
} from '../data/mockData'

type ConnectionState = '未测试' | '模拟连接成功' | '配置缺失'

function ExportSettings() {
  const [toast, setToast] = useState('')
  const [defaultPublishMethod, setDefaultPublishMethod] = useState<WebsitePublishMethod>('手动复制发布')
  const [defaultExportFormat, setDefaultExportFormat] = useState<'Markdown' | 'HTML' | '纯文本'>('Markdown')
  const [defaultPublishPath, setDefaultPublishPath] = useState('/blog/seo-articles')
  const [defaultSaveState, setDefaultSaveState] = useState<WebsiteDefaultSaveState>('加入待发布列表')

  const [apiUrl, setApiUrl] = useState('https://api.example.com/articles')
  const [apiToken, setApiToken] = useState('')
  const [apiPublishPath, setApiPublishPath] = useState('/blog/seo-articles')
  const [requestMethod, setRequestMethod] = useState<WebsiteRequestMethod>('POST')
  const [contentFormat, setContentFormat] = useState<WebsiteContentFormat>('JSON')
  const [isMockApiEnabled, setIsMockApiEnabled] = useState(true)
  const [connectionState, setConnectionState] = useState<ConnectionState>('未测试')
  const [pendingItems, setPendingItems] = useState<PendingPublishRecord[]>(pendingPublishRecords)

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast('')
    }, 2200)
  }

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
    showToast('配置已保存，当前为 Demo 模式，不会请求真实接口。')
  }

  const handleTestConnection = () => {
    const hasRequiredConfig = apiUrl.trim() && apiPublishPath.trim() && isMockApiEnabled
    setConnectionState(hasRequiredConfig ? '模拟连接成功' : '配置缺失')
  }

  const handleCopyContent = (record: PendingPublishRecord) => {
    showToast(`已复制发布内容。`)
    void record
  }

  const handleMockPublish = (record: PendingPublishRecord) => {
    showToast('已完成模拟发布，Demo 模式下不会真正发布到官网。')
    void record
  }

  const handleRemovePending = (record: PendingPublishRecord) => {
    setPendingItems((current) => current.filter((item) => item.id !== record.id))
    showToast('已从待发布列表移除。')
  }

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
        {toast ? <div className="toast-message toast-message--success">{toast}</div> : null}
      </section>

      <SectionCard
        title="发布方式设置"
        description="选择内容从系统进入官网或外部渠道的方式。V1 默认以手动复制和导出为主。"
        aside={<StatusBadge label="V1 Demo" tone="yellow" />}
      >
        <div className="publish-method-grid">
          {websitePublishMethodOptions.map((item) => {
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
                  onChange={() => setDefaultPublishMethod(item.value as WebsitePublishMethod)}
                />
                <strong>{item.label}</strong>
                <span>
                  {item.value === '手动复制发布' && '适合运营人员手动粘贴到官网后台，作为 V1 主流程。'}
                  {item.value === '导出 Markdown' && '用于给外部 CMS 或编辑器继续处理，不生成真实文件。'}
                  {item.value === '导出 HTML' && '用于模拟官网富文本接入思路，保留结构化内容格式。'}
                  {item.value === '模拟官网 API 对接' && '仅展示对接方式与字段配置，不请求真实官网接口。'}
                </span>
              </label>
            )
          })}
        </div>

        <div className="form-grid export-settings-grid">
          <label className="field">
            <span>默认导出格式</span>
            <select
              value={defaultExportFormat}
              onChange={(event) => setDefaultExportFormat(event.target.value as 'Markdown' | 'HTML' | '纯文本')}
            >
              {websiteExportFormatOptions.map((item) => (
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
            <input value={defaultPublishPath} onChange={(event) => setDefaultPublishPath(event.target.value)} />
          </label>
        </div>

        <div className="export-settings-note export-settings-note--warning">
          <strong>版本说明</strong>
          <p>
            V1 先支持复制发布内容、导出格式配置和模拟官网 API 对接；真实 CMS 发布、权限鉴权和自动发布将在后续版本中接入。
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
          <p>当前配置只用于展示官网内容接收字段与参数结构，不会进行真实鉴权，也不会发送网络请求。</p>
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
            <strong>{defaultExportFormat}</strong>
          </div>
          <div className="connection-overview__item">
            <span>当前发布方式</span>
            <strong>{defaultPublishMethod}</strong>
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
        description="展示从内容生成记录中点击“发布准备”并加入待发布列表的内容。V1 使用 mock 数据模拟。"
        aside={<StatusBadge label={`${pendingItems.length} 条待处理`} tone="yellow" />}
      >
        <div className="export-settings-note export-settings-note--pink">
          <strong>职责边界</strong>
          <p>
            内容生成记录负责正式内容资产管理，包括查看、导出、发布准备；官网对接 / 导出设置负责全局发布配置、模拟连接和待发布内容管理。
          </p>
          <p>V1 链路为：内容生成记录 → 发布准备 → 加入待发布列表 → 官网对接 / 导出设置 → 复制内容 / 模拟发布 / 移除。</p>
        </div>

        {pendingItems.length ? (
          <div className="publish-queue-table">
            <div className="publish-queue-table__head">
              <span>内容标题</span>
              <span>文章类型</span>
              <span>发布格式</span>
              <span>发布路径</span>
              <span>加入时间</span>
              <span>操作</span>
            </div>
            {pendingItems.map((record) => (
              <div key={record.id} className="publish-queue-table__row">
                <strong>{record.title}</strong>
                <span className="table-tag table-tag--purple">{record.articleType}</span>
                <span>{record.publishFormat}</span>
                <span>{record.publishPath}</span>
                <span>{record.queuedAt}</span>
                <div className="task-center-table__actions">
                  <button type="button" className="button button--table" onClick={() => handleCopyContent(record)}>
                    复制内容
                  </button>
                  <button type="button" className="button button--table" onClick={() => handleMockPublish(record)}>
                    模拟发布
                  </button>
                  <button type="button" className="button button--table button--danger" onClick={() => handleRemovePending(record)}>
                    移除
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
    </div>
  )
}

export default ExportSettings
