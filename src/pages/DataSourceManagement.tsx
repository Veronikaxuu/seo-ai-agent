import { useEffect, useMemo, useRef, useState } from 'react'
import DataSourceTable from '../components/DataSourceTable'
import MockResultPanel from '../components/MockResultPanel'
import SectionCard from '../components/SectionCard'
import {
  articleMaterialTypeOptions,
  articleKnowledgeCategoryMap,
  contentExtractionOptions,
  fileKnowledgeCategoryMap,
  fileTypeOptions,
  getArticleParsedResult,
  getFileParsedResult,
  getWebsiteParsedResult,
  uploadedFileNames,
  websiteKnowledgeCategoryMap,
  websiteSourceTypeOptions,
  type ParsedResultItem,
} from '../data/mockData'
import { createDataSource, deleteDataSource, getDataSources, type DataSourceListItem } from '../lib/dataSources'
import { analyzeSource, type AnalyzeSourceResponse } from '../lib/sourceAnalysis'

type WebsiteForm = {
  name: string
  url: string
  sourceType: string
  extractionMode: string
  manualContent: string
}

type FileForm = {
  fileType: string
}

type ArticleForm = {
  sourceName: string
  articleUrl: string
  articleTitle: string
  articleContent: string
  keywords: string
  materialType: string
}

const initialWebsiteForm: WebsiteForm = {
  name: '企业官网首页',
  url: 'https://example.com',
  sourceType: '企业官网',
  extractionMode: '智能识别正文（推荐）',
  manualContent: '',
}

const initialFileForm: FileForm = {
  fileType: '产品介绍',
}

const initialArticleForm: ArticleForm = {
  sourceName: '行业前沿资讯',
  articleUrl: 'https://example.com/article',
  articleTitle: '2026年美妆行业内容趋势',
  articleContent: '',
  keywords: '',
  materialType: '行业资讯',
}

type ToastState = {
  type: 'success' | 'error'
  message: string
}

function readParsedValue(
  items: ReturnType<typeof getWebsiteParsedResult>,
  label: string,
): string | string[] | undefined {
  return items.find((item) => item.label === label)?.value
}

function toStringArray(value: string | string[] | undefined): string[] {
  if (!value) {
    return []
  }

  return Array.isArray(value) ? value : [value]
}

function toText(value: string | string[] | undefined): string {
  if (!value) {
    return ''
  }

  return Array.isArray(value) ? value.join('、') : value
}

function splitKeywordText(value: string): string[] {
  return value
    .split(/[，,、]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildParsedResult(items: ReturnType<typeof getWebsiteParsedResult>): Record<string, string | string[]> {
  return items.reduce<Record<string, string | string[]>>((result, item) => {
    result[item.label] = item.value
    return result
  }, {})
}

function buildMockContent(items: ReturnType<typeof getWebsiteParsedResult>): string {
  return items
    .map((item) => `${item.label}：${Array.isArray(item.value) ? item.value.join('、') : item.value}`)
    .join('\n')
}

function buildArticleParsedItems(result: AnalyzeSourceResponse): ParsedResultItem[] {
  return [
    { label: '系统归类', value: result.sourceCategory },
    { label: '文章摘要', value: result.summary },
    { label: '核心观点', value: result.coreInsights },
    { label: '行业关键词', value: result.keywords },
    { label: '可复用选题', value: result.reusableTopics },
    { label: '参考价值标签', value: result.valueTags },
    { label: '建议文章类型', value: result.suggestedArticleTypes },
    { label: '解析置信度', value: `${result.confidence}%` },
  ]
}

function getFileMimeType(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase()

  if (extension === 'pdf') {
    return 'application/pdf'
  }

  if (extension === 'docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  }

  if (extension === 'md') {
    return 'text/markdown'
  }

  if (extension === 'txt') {
    return 'text/plain'
  }

  return 'application/octet-stream'
}

function DataSourceManagement() {
  const [websiteForm, setWebsiteForm] = useState<WebsiteForm>(initialWebsiteForm)
  const [fileForm, setFileForm] = useState<FileForm>(initialFileForm)
  const [articleForm, setArticleForm] = useState<ArticleForm>(initialArticleForm)
  const [websiteParsed, setWebsiteParsed] = useState(false)
  const [fileParsed, setFileParsed] = useState(false)
  const [articleParsed, setArticleParsed] = useState(false)
  const [articleAnalysisResult, setArticleAnalysisResult] = useState<AnalyzeSourceResponse | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [dataSources, setDataSources] = useState<DataSourceListItem[]>([])
  const [isLoadingSources, setIsLoadingSources] = useState(true)
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const uploadedFilesText = useMemo(() => `${uploadedFileNames.length} 个 mock 文件待处理`, [])

  const updateArticleForm = (updater: (current: ArticleForm) => ArticleForm) => {
    setArticleForm((current) => updater(current))
    setArticleParsed(false)
    setArticleAnalysisResult(null)
  }

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
    }

    setToast({ type, message })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 2400)
  }

  const loadDataSources = async () => {
    setIsLoadingSources(true)

    try {
      const rows = await getDataSources()
      setDataSources(rows)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`读取数据源列表失败：${message}`, 'error')
    } finally {
      setIsLoadingSources(false)
    }
  }

  useEffect(() => {
    void loadDataSources()

    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const handleWebsiteSubmit = async (mode: 'test' | 'save') => {
    if (!websiteForm.name.trim() || !websiteForm.url.trim()) {
      showToast('请先填写数据源名称和网页 URL。', 'error')
      return
    }

    if (websiteForm.extractionMode === '手动粘贴正文' && !websiteForm.manualContent.trim()) {
      showToast('当前为手动粘贴正文模式，请先输入正文内容。', 'error')
      return
    }

    setWebsiteParsed(true)
    setActionLoadingKey(`website-${mode}`)

    try {
      const parsedItems = getWebsiteParsedResult(websiteForm.sourceType)
      const summary = toText(readParsedValue(parsedItems, '正文摘要'))
      const rawContent =
        websiteForm.extractionMode === '手动粘贴正文' && websiteForm.manualContent.trim()
          ? websiteForm.manualContent.trim()
          : buildMockContent(parsedItems)
      const keywords = [
        ...toStringArray(readParsedValue(parsedItems, '行业关键词')),
        ...toStringArray(readParsedValue(parsedItems, '长尾关键词建议')),
      ]

      await createDataSource({
        name: websiteForm.name.trim(),
        sourceType: 'website',
        sourceCategory: websiteKnowledgeCategoryMap[websiteForm.sourceType] ?? '品牌与企业资料',
        sourceSubtype: websiteForm.sourceType,
        extractionMode: websiteForm.extractionMode,
        sourceUrl: websiteForm.url.trim(),
        rawContent,
        keywords,
        parsedSummary: summary,
        parsedResult: buildParsedResult(parsedItems),
        extraMetadata: {
          module: 'website',
          action: mode,
          manualContent: websiteForm.manualContent.trim(),
          formSnapshot: websiteForm,
        },
      })

      await loadDataSources()
      showToast(mode === 'test' ? '已模拟抓取并保存到 Supabase。' : '已保存到企业内容知识库。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`官网数据源保存失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleFileSubmit = async (mode: 'parse' | 'save') => {
    setFileParsed(true)
    setActionLoadingKey(`file-${mode}`)

    try {
      const parsedItems = getFileParsedResult(fileForm.fileType)
      const summary = toText(readParsedValue(parsedItems, '文档摘要'))
      const rawContent = buildMockContent(parsedItems)
      const keywords = toStringArray(readParsedValue(parsedItems, '行业关键词'))

      await Promise.all(
        uploadedFileNames.map((fileName) =>
          createDataSource({
            name: fileName,
            sourceType: 'file',
            sourceCategory: fileKnowledgeCategoryMap[fileForm.fileType] ?? '产品与服务资料',
            sourceSubtype: fileForm.fileType,
            fileName,
            mimeType: getFileMimeType(fileName),
            rawContent,
            keywords,
            parsedSummary: summary,
            parsedResult: buildParsedResult(parsedItems),
            extraMetadata: {
              module: 'file',
              action: mode,
              fileType: fileForm.fileType,
              formSnapshot: fileForm,
            },
          }),
        ),
      )

      await loadDataSources()
      showToast(
        mode === 'parse'
          ? `已解析并保存 ${uploadedFileNames.length} 个 mock 文件。`
          : `已保存 ${uploadedFileNames.length} 个 mock 文件到知识库。`,
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`文件数据源保存失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleArticleSave = async () => {
    if (!articleAnalysisResult) {
      showToast('请先解析文章，再保存为行业参考资料。', 'error')
      return
    }

    if (!articleForm.articleTitle.trim()) {
      showToast('请先填写文章标题。', 'error')
      return
    }

    setActionLoadingKey('article-save')

    try {
      const articleKeywords = splitKeywordText(articleForm.keywords)
      const mergedKeywords = [...new Set([...articleAnalysisResult.keywords, ...articleKeywords])]

      await createDataSource({
        name: articleForm.sourceName.trim() || articleForm.articleTitle.trim(),
        sourceType: 'article',
        sourceCategory:
          articleKnowledgeCategoryMap[articleForm.materialType] ??
          articleAnalysisResult.sourceCategory ??
          '行业与趋势资料',
        sourceSubtype: articleForm.materialType,
        sourceUrl: articleForm.articleUrl.trim() || null,
        articleTitle: articleForm.articleTitle.trim(),
        rawContent: articleForm.articleContent.trim(),
        keywords: mergedKeywords,
        parsedSummary: articleAnalysisResult.summary,
        parsedResult: articleAnalysisResult,
        extraMetadata: {
          module: 'article',
          action: 'save',
          sourceName: articleForm.sourceName.trim(),
          coreInsights: articleAnalysisResult.coreInsights,
          reusableTopics: articleAnalysisResult.reusableTopics,
          valueTags: articleAnalysisResult.valueTags,
          suggestedArticleTypes: articleAnalysisResult.suggestedArticleTypes,
          confidence: articleAnalysisResult.confidence,
          userKeywords: articleKeywords,
          formSnapshot: articleForm,
        },
      })

      await loadDataSources()
      showToast('已保存为行业参考资料。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`文章数据源保存失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleArticleAnalyze = async () => {
    if (!articleForm.articleContent.trim()) {
      showToast('请先输入或粘贴需要解析的文章正文。', 'error')
      return
    }

    setActionLoadingKey('article-analyze')
    setArticleParsed(false)
    setArticleAnalysisResult(null)
    setToast(null)

    try {
      const result = await analyzeSource({
        sourceType: 'article',
        sourceName: articleForm.sourceName.trim(),
        sourceUrl: articleForm.articleUrl.trim(),
        title: articleForm.articleTitle.trim(),
        rawContent: articleForm.articleContent.trim(),
        userKeywords: splitKeywordText(articleForm.keywords),
        sourceCategory: articleKnowledgeCategoryMap[articleForm.materialType] ?? '行业与趋势资料',
      })

      setArticleAnalysisResult(result)
      setArticleParsed(true)
      showToast('文章已完成 AI 解析，可保存为行业参考资料。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setArticleParsed(false)
      setArticleAnalysisResult(null)
      showToast(`解析文章失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleDeleteDataSource = async (id: string) => {
    const confirmed = window.confirm('确认删除这个数据源吗？')

    if (!confirmed) {
      return
    }

    setDeletingId(id)

    try {
      await deleteDataSource(id)
      await loadDataSources()
      showToast('数据源已删除。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`删除数据源失败：${message}`, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  const handleViewSummary = (row: DataSourceListItem) => {
    window.alert(row.summary || '当前数据源暂无摘要。')
  }

  return (
    <div className="data-source-page">
      <section className="page-title-banner">
        <div>
          <span className="page-title-banner__tag">Knowledge Base</span>
          <h1>数据源管理</h1>
          <p>通过官网网页、公司资料和行业文章沉淀企业内容知识库，为 AI SEO 文章生成提供知识来源。</p>
        </div>
        {toast ? (
          <div className={`toast-message ${toast.type === 'error' ? 'toast-message--error' : 'toast-message--success'}`}>
            {toast.message}
          </div>
        ) : null}
      </section>

      <SectionCard
        title="官网网页抓取"
        description="输入单个公开网页 URL 或手动粘贴正文，模拟抓取网页内容并由 AI 提取企业信息。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="form-grid">
              <label className="field field--full">
                <span>数据源名称</span>
                <input
                  value={websiteForm.name}
                  placeholder="例如：企业官网首页"
                  onChange={(event) => setWebsiteForm((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>网页 URL</span>
                <input
                  value={websiteForm.url}
                  placeholder="https://example.com"
                  onChange={(event) => setWebsiteForm((current) => ({ ...current, url: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>数据源类型</span>
                <select
                  value={websiteForm.sourceType}
                  onChange={(event) => setWebsiteForm((current) => ({ ...current, sourceType: event.target.value }))}
                >
                  {websiteSourceTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>内容提取方式</span>
                <select
                  value={websiteForm.extractionMode}
                  onChange={(event) =>
                    setWebsiteForm((current) => ({ ...current, extractionMode: event.target.value }))
                  }
                >
                  {contentExtractionOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              {websiteForm.extractionMode === '手动粘贴正文' ? (
                <label className="field field--full">
                  <span>正文输入框</span>
                  <textarea
                    rows={5}
                    placeholder="粘贴网页正文内容，用于模拟解析"
                    value={websiteForm.manualContent}
                    onChange={(event) =>
                      setWebsiteForm((current) => ({ ...current, manualContent: event.target.value }))
                    }
                  />
                </label>
              ) : null}
            </div>

            <div className="module-actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void handleWebsiteSubmit('test')}
                disabled={actionLoadingKey === 'website-test' || actionLoadingKey === 'website-save'}
              >
                {actionLoadingKey === 'website-test' ? '保存中...' : '测试抓取内容'}
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleWebsiteSubmit('save')}
                disabled={actionLoadingKey === 'website-test' || actionLoadingKey === 'website-save'}
              >
                {actionLoadingKey === 'website-save' ? '保存中...' : '保存为数据源'}
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {websiteParsed ? (
              <MockResultPanel
                title="Mock 抓取 / 解析结果"
                description="模拟抓取网页正文并提取企业信息，供后续 AI 文章生成引用。"
                statusLabel="已解析"
                statusTone="green"
                items={getWebsiteParsedResult(websiteForm.sourceType)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--purple">
                <strong>待测试抓取内容</strong>
                <p>点击“测试抓取内容”后，将在这里展示页面标题、摘要、企业信息和关键词建议等 mock 解析结果。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 支持单个公开网页 URL 和手动粘贴正文；暂不支持自动爬取完整站点、定时抓取、登录页面抓取和复杂反爬处理。
        </div>
      </SectionCard>

      <SectionCard
        title="公司资料知识库上传"
        description="上传企业资料文件并模拟 AI 解析结果，沉淀为公司资料知识库。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="upload-dropzone">
              <strong>点击或拖拽上传公司资料</strong>
              <p>支持 PDF / Word / txt / Markdown</p>
              <span>单文件建议：10MB 以内</span>
            </div>

            <div className="form-grid">
              <label className="field field--full">
                <span>文件类型</span>
                <select
                  value={fileForm.fileType}
                  onChange={(event) => setFileForm({ fileType: event.target.value })}
                >
                  {fileTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="uploaded-file-list">
              <div className="field__row">
                <span>已上传文件列表</span>
                <span>{uploadedFilesText}</span>
              </div>
              {uploadedFileNames.map((fileName) => (
                <div key={fileName} className="uploaded-file-item">
                  <strong>{fileName}</strong>
                  <span>{fileForm.fileType}</span>
                </div>
              ))}
            </div>

            <div className="module-actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void handleFileSubmit('parse')}
                disabled={actionLoadingKey === 'file-parse' || actionLoadingKey === 'file-save'}
              >
                {actionLoadingKey === 'file-parse' ? '保存中...' : '解析文件'}
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleFileSubmit('save')}
                disabled={actionLoadingKey === 'file-parse' || actionLoadingKey === 'file-save'}
              >
                {actionLoadingKey === 'file-save' ? '保存中...' : '保存到知识库'}
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {fileParsed ? (
              <MockResultPanel
                title="Mock AI 解析结果"
                description="模拟从公司资料中提取产品信息、目标客户和可用于文章生成的主题。"
                statusLabel="已解析"
                statusTone="green"
                items={getFileParsedResult(fileForm.fileType)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--pink">
                <strong>待解析文件</strong>
                <p>点击“解析文件”后，将在这里展示文档摘要、产品信息、行业关键词和可生成文章主题等 mock 结果。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 先支持 PDF / Word / txt / Markdown 的文本类资料解析模拟；Excel、PPT、扫描版 PDF OCR、多文件向量检索和引用溯源作为后续规划。
        </div>
      </SectionCard>

      <SectionCard
        title="公众号 / 行业文章导入"
        description="通过链接或正文粘贴导入公众号文章、行业文章或竞品内容，作为 SEO 文章生成参考资料。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="form-grid">
              <label className="field">
                <span>文章来源名称</span>
                <input
                  value={articleForm.sourceName}
                  placeholder="例如：行业前沿资讯"
                  onChange={(event) => updateArticleForm((current) => ({ ...current, sourceName: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>文章链接</span>
                <input
                  value={articleForm.articleUrl}
                  placeholder="粘贴公众号文章链接或行业文章链接"
                  onChange={(event) => updateArticleForm((current) => ({ ...current, articleUrl: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>文章标题</span>
                <input
                  value={articleForm.articleTitle}
                  placeholder="例如：2026年美妆行业内容趋势"
                  onChange={(event) => updateArticleForm((current) => ({ ...current, articleTitle: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>文章正文</span>
                <textarea
                  rows={5}
                  placeholder="如果链接无法解析，可手动粘贴文章正文"
                  value={articleForm.articleContent}
                  onChange={(event) =>
                    updateArticleForm((current) => ({ ...current, articleContent: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>关键词标签</span>
                <input
                  value={articleForm.keywords}
                  placeholder="多个关键词用逗号分隔"
                  onChange={(event) => updateArticleForm((current) => ({ ...current, keywords: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>资料类型</span>
                <select
                  value={articleForm.materialType}
                  onChange={(event) =>
                    updateArticleForm((current) => ({ ...current, materialType: event.target.value }))
                  }
                >
                  {articleMaterialTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="module-actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void handleArticleAnalyze()}
                disabled={actionLoadingKey === 'article-analyze' || actionLoadingKey === 'article-save'}
              >
                {actionLoadingKey === 'article-analyze' ? '解析中...' : '解析文章'}
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleArticleSave()}
                disabled={actionLoadingKey === 'article-save' || actionLoadingKey === 'article-analyze'}
              >
                {actionLoadingKey === 'article-save' ? '保存中...' : '保存为行业参考资料'}
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {articleParsed ? (
              <MockResultPanel
                title="AI 解析结果"
                description="基于当前文章正文生成结构化解析结果，可作为行业参考资料保存到知识库。"
                statusLabel="已解析"
                statusTone="green"
                items={articleAnalysisResult ? buildArticleParsedItems(articleAnalysisResult) : getArticleParsedResult(articleForm.materialType)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--yellow">
                <strong>待解析文章</strong>
                <p>点击“解析文章”后，将在这里展示文章摘要、核心观点、行业关键词、可复用选题和参考价值标签。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 支持文章链接导入和手动正文粘贴；公众号 ID 自动抓取、定时抓取、关键词过滤自动采集作为后续规划。
        </div>
      </SectionCard>

      <SectionCard title="已配置数据源列表" description="统一查看当前已入库的官网、文件和文章类数据源。">
        <DataSourceTable
          rows={dataSources}
          isLoading={isLoadingSources}
          deletingId={deletingId}
          onDelete={(id) => void handleDeleteDataSource(id)}
          onViewSummary={handleViewSummary}
        />
      </SectionCard>
    </div>
  )
}

export default DataSourceManagement
