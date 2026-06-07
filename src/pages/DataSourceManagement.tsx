import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import DataSourceTable from '../components/DataSourceTable'
import MockResultPanel from '../components/MockResultPanel'
import SectionCard from '../components/SectionCard'
import {
  articleMaterialTypeOptions,
  articleKnowledgeCategoryMap,
  fileKnowledgeCategoryMap,
  fileTypeOptions,
  getArticleParsedResult,
  websiteKnowledgeCategoryMap,
  websiteSourceTypeOptions,
  type ParsedResultItem,
} from '../data/mockData'
import { createDataSource, deleteDataSource, getDataSources, type DataSourceListItem } from '../lib/dataSources'
import { analyzeSource, type AnalyzeSourceResponse } from '../lib/sourceAnalysis'
import { fetchWebsiteContent, type FetchWebsiteResponse } from '../lib/websiteFetch'

type WebsiteForm = {
  name: string
  url: string
  sourceType: string
}

type FileForm = {
  fileType: string
  title: string
  manualContent: string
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
}

const initialFileForm: FileForm = {
  fileType: '产品介绍',
  title: '',
  manualContent: '',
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

function splitKeywordText(value: string): string[] {
  return value
    .split(/[，,、]/)
    .map((item) => item.trim())
    .filter(Boolean)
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

function buildWebsiteParsedItems(
  fetchResult: FetchWebsiteResponse | null,
  analysisResult: AnalyzeSourceResponse | null,
): ParsedResultItem[] {
  if (!fetchResult) {
    return []
  }

  const items: ParsedResultItem[] = [
    { label: '页面标题', value: fetchResult.title || '未识别到标题' },
    { label: 'Meta Description', value: fetchResult.metaDescription || '未识别到 Meta Description' },
  ]

  if (!analysisResult) {
    items.push({ label: '页面摘要', value: '网页抓取成功，AI 解析失败，请重试。' })
    items.push({ label: '核心信息', value: [`正文已抓取，约 ${fetchResult.wordCount} 字`, '可重新点击“测试抓取内容”再次发起 AI 解析'] })
    return items
  }

  items.push(
    { label: '系统归类', value: analysisResult.sourceCategory },
    { label: '页面摘要', value: analysisResult.summary },
    { label: '核心信息', value: analysisResult.coreInsights },
    { label: '关键词', value: analysisResult.keywords },
    { label: '可复用选题', value: analysisResult.reusableTopics },
    { label: '参考价值标签', value: analysisResult.valueTags },
    { label: '建议文章类型', value: analysisResult.suggestedArticleTypes },
  )

  return items
}

function buildFileParsedItems(result: AnalyzeSourceResponse): ParsedResultItem[] {
  return [
    { label: '系统归类', value: result.sourceCategory },
    { label: '资料摘要', value: result.summary },
    { label: '核心信息', value: result.coreInsights },
    { label: '关键词', value: result.keywords },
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

function getFileExtension(fileName: string): string {
  return fileName.split('.').pop()?.toLowerCase() ?? ''
}

function isSupportedTextFile(fileName: string): boolean {
  const extension = getFileExtension(fileName)
  return extension === 'txt' || extension === 'md'
}

function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '')
    }

    reader.onerror = () => {
      reject(new Error('文件读取失败，请重试或改为手动粘贴正文。'))
    }

    reader.readAsText(file)
  })
}

function DataSourceManagement() {
  const [websiteForm, setWebsiteForm] = useState<WebsiteForm>(initialWebsiteForm)
  const [fileForm, setFileForm] = useState<FileForm>(initialFileForm)
  const [articleForm, setArticleForm] = useState<ArticleForm>(initialArticleForm)
  const [fileParsed, setFileParsed] = useState(false)
  const [articleParsed, setArticleParsed] = useState(false)
  const [websiteFetchResult, setWebsiteFetchResult] = useState<FetchWebsiteResponse | null>(null)
  const [websiteAnalysisResult, setWebsiteAnalysisResult] = useState<AnalyzeSourceResponse | null>(null)
  const [fileAnalysisResult, setFileAnalysisResult] = useState<AnalyzeSourceResponse | null>(null)
  const [articleAnalysisResult, setArticleAnalysisResult] = useState<AnalyzeSourceResponse | null>(null)
  const [selectedUploadNames, setSelectedUploadNames] = useState<string[]>([])
  const [fileContent, setFileContent] = useState('')
  const [selectedTextFileName, setSelectedTextFileName] = useState<string | null>(null)
  const [selectedTextFileMimeType, setSelectedTextFileMimeType] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [dataSources, setDataSources] = useState<DataSourceListItem[]>([])
  const [isLoadingSources, setIsLoadingSources] = useState(true)
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const uploadedFilesText = useMemo(() => {
    if (selectedUploadNames.length === 0) {
      return '未选择文件'
    }

    return `${selectedUploadNames.length} 个文件待处理`
  }, [selectedUploadNames])

  const resetFileAnalysis = () => {
    setFileParsed(false)
    setFileAnalysisResult(null)
  }

  const resetWebsiteAnalysis = () => {
    setWebsiteFetchResult(null)
    setWebsiteAnalysisResult(null)
  }

  const updateWebsiteForm = (updater: (current: WebsiteForm) => WebsiteForm) => {
    setWebsiteForm((current) => updater(current))
    resetWebsiteAnalysis()
  }

  const updateFileForm = (updater: (current: FileForm) => FileForm) => {
    setFileForm((current) => updater(current))
    resetFileAnalysis()
  }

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

  const handleUnsupportedFileSelection = (fileName: string) => {
    setSelectedTextFileName(null)
    setSelectedTextFileMimeType(null)
    setFileContent('')
    showToast(
      `已选择 ${fileName}。V1 目前仅真实支持 txt / md 文本文件解析，PDF / Word 将在后续版本支持。`,
      'error',
    )
  }

  const handleSelectedFiles = async (files: File[]) => {
    if (files.length === 0) {
      return
    }

    const primaryFile = files[0]
    setSelectedUploadNames(files.map((file) => file.name))
    resetFileAnalysis()
    setToast(null)

    if (files.length > 1) {
      showToast('V1 每次仅支持解析一个 txt / md 文件，将以当前第一个文件为准。', 'error')
    }

    updateFileForm((current) => ({
      ...current,
      title: current.title.trim() ? current.title : primaryFile.name.replace(/\.[^.]+$/, ''),
    }))

    if (!isSupportedTextFile(primaryFile.name)) {
      handleUnsupportedFileSelection(primaryFile.name)
      return
    }

    try {
      const text = await readTextFile(primaryFile)
      setSelectedTextFileName(primaryFile.name)
      setSelectedTextFileMimeType(primaryFile.type || getFileMimeType(primaryFile.name))
      setFileContent(text)
      setFileForm((current) => ({
        ...current,
        title: current.title.trim() ? current.title : primaryFile.name.replace(/\.[^.]+$/, ''),
        manualContent: current.manualContent.trim() ? current.manualContent : text,
      }))
      showToast(`已读取文件内容：${primaryFile.name}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setSelectedTextFileName(null)
      setSelectedTextFileMimeType(null)
      setFileContent('')
      showToast(`读取文件失败：${message}`, 'error')
    }
  }

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    void handleSelectedFiles(files)
    event.target.value = ''
  }

  const handleFileDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    void handleSelectedFiles(Array.from(event.dataTransfer.files ?? []))
  }

  const handleFileDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  const handleWebsiteTest = async () => {
    if (!websiteForm.url.trim()) {
      showToast('请输入需要抓取的网页 URL。', 'error')
      return
    }

    setActionLoadingKey('website-test')
    setWebsiteFetchResult(null)
    setWebsiteAnalysisResult(null)
    setToast(null)

    try {
      const fetchResult = await fetchWebsiteContent({
        url: websiteForm.url.trim(),
      })

      setWebsiteFetchResult(fetchResult)

      try {
        const fallbackName = websiteForm.name.trim() || fetchResult.title || '未命名网页'
        const mappedCategory = websiteKnowledgeCategoryMap[websiteForm.sourceType] ?? '品牌与企业资料'
        const analyzeResult = await analyzeSource({
          sourceType: 'website',
          sourceName: fallbackName,
          sourceUrl: websiteForm.url.trim(),
          title: fetchResult.title,
          rawContent: fetchResult.textContent,
          userKeywords: [],
          sourceCategory: mappedCategory,
        })

        setWebsiteAnalysisResult(analyzeResult)
        showToast('网页已完成抓取和 AI 解析，可保存为数据源。')
      } catch (error) {
        const message = error instanceof Error ? error.message : '未知错误'
        setWebsiteAnalysisResult(null)
        showToast(`网页抓取成功，但 AI 解析失败：${message}`, 'error')
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`官网网页抓取失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleWebsiteSave = async () => {
    if (!websiteFetchResult) {
      showToast('请先测试抓取内容。', 'error')
      return
    }

    if (!websiteAnalysisResult) {
      showToast('网页已抓取成功，但 AI 解析未完成，请重新测试抓取内容。', 'error')
      return
    }

    setActionLoadingKey('website-save')

    try {
      const mappedCategory = websiteKnowledgeCategoryMap[websiteForm.sourceType] ?? '品牌与企业资料'
      const sourceName = websiteForm.name.trim() || websiteFetchResult.title || '未命名网页'

      await createDataSource({
        name: sourceName,
        sourceType: 'website',
        sourceCategory: websiteAnalysisResult.sourceCategory || mappedCategory,
        sourceSubtype: websiteForm.sourceType,
        sourceUrl: websiteForm.url.trim(),
        rawContent: websiteFetchResult.textContent,
        keywords: websiteAnalysisResult.keywords,
        parsedSummary: websiteAnalysisResult.summary,
        parsedResult: websiteAnalysisResult,
        extraMetadata: {
          module: 'website',
          action: 'save',
          pageTitle: websiteFetchResult.title,
          metaDescription: websiteFetchResult.metaDescription,
          wordCount: websiteFetchResult.wordCount,
          coreInsights: websiteAnalysisResult.coreInsights,
          reusableTopics: websiteAnalysisResult.reusableTopics,
          valueTags: websiteAnalysisResult.valueTags,
          suggestedArticleTypes: websiteAnalysisResult.suggestedArticleTypes,
          confidence: websiteAnalysisResult.confidence,
          formSnapshot: websiteForm,
        },
      })

      await loadDataSources()
      showToast('已保存到企业内容知识库。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`官网数据源保存失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleFileAnalyze = async () => {
    const rawContent = fileForm.manualContent.trim() || fileContent.trim()

    if (!rawContent) {
      showToast('请先上传 txt / md 文件或粘贴资料正文。', 'error')
      return
    }

    setActionLoadingKey('file-parse')
    resetFileAnalysis()
    setToast(null)

    try {
      const fallbackCategory = fileKnowledgeCategoryMap[fileForm.fileType] ?? '产品与服务资料'
      const fallbackTitle = selectedTextFileName || fileForm.title.trim() || fallbackCategory
      const result = await analyzeSource({
        sourceType: 'file',
        sourceName: selectedTextFileName || fileForm.title.trim() || fallbackCategory,
        sourceUrl: '',
        title: fallbackTitle,
        rawContent,
        userKeywords: [],
        sourceCategory: fallbackCategory,
      })

      setFileAnalysisResult(result)
      setFileParsed(true)
      showToast('公司资料已完成 AI 解析，可保存到知识库。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      resetFileAnalysis()
      showToast(`解析文件失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleFileSave = async () => {
    if (!fileAnalysisResult) {
      showToast('请先解析文件，再保存到知识库。', 'error')
      return
    }

    const rawContent = fileForm.manualContent.trim() || fileContent.trim()

    if (!rawContent) {
      showToast('请先上传 txt / md 文件或粘贴资料正文。', 'error')
      return
    }

    setActionLoadingKey('file-save')

    try {
      const fallbackCategory = fileKnowledgeCategoryMap[fileForm.fileType] ?? '产品与服务资料'
      const sourceName = selectedTextFileName || fileForm.title.trim() || fileAnalysisResult.sourceCategory || fallbackCategory

      await createDataSource({
        name: sourceName,
        sourceType: 'file',
        sourceCategory: fileAnalysisResult.sourceCategory || fallbackCategory,
        sourceSubtype: fileForm.fileType,
        fileName: selectedTextFileName,
        mimeType: selectedTextFileMimeType,
        rawContent,
        keywords: fileAnalysisResult.keywords,
        parsedSummary: fileAnalysisResult.summary,
        parsedResult: fileAnalysisResult,
        extraMetadata: {
          module: 'file',
          action: 'save',
          title: fileForm.title.trim(),
          coreInsights: fileAnalysisResult.coreInsights,
          reusableTopics: fileAnalysisResult.reusableTopics,
          valueTags: fileAnalysisResult.valueTags,
          suggestedArticleTypes: fileAnalysisResult.suggestedArticleTypes,
          confidence: fileAnalysisResult.confidence,
          selectedFileNames: selectedUploadNames,
          fileType: fileForm.fileType,
          formSnapshot: fileForm,
        },
      })

      await loadDataSources()
      showToast('已保存到公司资料知识库。')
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
        description="输入单个公开网页 URL，抓取页面正文并由 AI 提取可复用的企业知识信息。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="form-grid">
              <label className="field field--full">
                <span>数据源名称</span>
                <input
                  value={websiteForm.name}
                  placeholder="例如：企业官网首页"
                  onChange={(event) => updateWebsiteForm((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>网页 URL</span>
                <input
                  value={websiteForm.url}
                  placeholder="https://example.com"
                  onChange={(event) => updateWebsiteForm((current) => ({ ...current, url: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>数据源类型</span>
                <select
                  value={websiteForm.sourceType}
                  onChange={(event) => updateWebsiteForm((current) => ({ ...current, sourceType: event.target.value }))}
                >
                  {websiteSourceTypeOptions.map((item) => (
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
                onClick={() => void handleWebsiteTest()}
                disabled={actionLoadingKey === 'website-test' || actionLoadingKey === 'website-save'}
              >
                {actionLoadingKey === 'website-test' ? '抓取解析中...' : '测试抓取内容'}
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleWebsiteSave()}
                disabled={actionLoadingKey === 'website-test' || actionLoadingKey === 'website-save'}
              >
                {actionLoadingKey === 'website-save' ? '保存中...' : '保存为数据源'}
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {actionLoadingKey === 'website-test' ? (
              <div className="result-placeholder result-placeholder--purple">
                <strong>抓取解析中</strong>
                <p>系统正在抓取网页正文并调用 AI 解析，请稍候。</p>
              </div>
            ) : websiteFetchResult ? (
              <MockResultPanel
                title="网页抓取 / AI 解析结果"
                description={
                  websiteAnalysisResult
                    ? `已完成单页抓取与 AI 解析，抓取正文约 ${websiteFetchResult.wordCount} 字。`
                    : `网页正文已抓取成功，抓取正文约 ${websiteFetchResult.wordCount} 字，当前 AI 解析未完成。`
                }
                statusLabel={websiteAnalysisResult ? '已解析' : '仅已抓取'}
                statusTone={websiteAnalysisResult ? 'green' : 'yellow'}
                items={buildWebsiteParsedItems(websiteFetchResult, websiteAnalysisResult)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--purple">
                <strong>待测试抓取内容</strong>
                <p>点击“测试抓取内容”后，将在这里展示页面标题、Meta Description、页面摘要、核心信息和关键词等真实解析结果。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 支持单个公开网页 URL 抓取；暂不支持整站爬取、登录页面、强反爬页面和复杂 JS 动态页面。
        </div>
      </SectionCard>

      <SectionCard
        title="公司资料知识库上传"
        description="上传 txt / md 文本资料，或手动输入公司资料正文，解析后沉淀为公司资料知识库。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.pdf,.doc,.docx,text/plain,text/markdown,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              multiple
              hidden
              onChange={handleFileInputChange}
            />
            <div
              className="upload-dropzone"
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleFileDragOver}
              onDrop={handleFileDrop}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
            >
              <strong>点击或拖拽上传公司资料</strong>
              <p>支持 PDF / Word / txt / Markdown</p>
              <span>单文件建议：10MB 以内</span>
            </div>

            <div className="form-grid">
              <label className="field field--full">
                <span>文件类型</span>
                <select value={fileForm.fileType} onChange={(event) => updateFileForm((current) => ({ ...current, fileType: event.target.value }))}>
                  {fileTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field--full">
                <span>资料标题</span>
                <input
                  value={fileForm.title}
                  placeholder="例如：企业品牌介绍、产品资料、服务说明"
                  onChange={(event) => updateFileForm((current) => ({ ...current, title: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>手动输入或粘贴资料正文</span>
                <textarea
                  rows={6}
                  value={fileForm.manualContent}
                  placeholder="请粘贴公司介绍、产品资料、FAQ、服务说明或品牌资料正文。"
                  onChange={(event) => updateFileForm((current) => ({ ...current, manualContent: event.target.value }))}
                />
              </label>
            </div>

            <div className="uploaded-file-list">
              <div className="field__row">
                <span>已上传文件列表</span>
                <span>{uploadedFilesText}</span>
              </div>
              {selectedUploadNames.length > 0 ? (
                selectedUploadNames.map((fileName, index) => (
                  <div key={`${fileName}-${index}`} className="uploaded-file-item">
                    <strong>{fileName}</strong>
                    <span>{index === 0 ? `${fileForm.fileType} · 当前解析文件` : `${fileForm.fileType} · 仅展示`}</span>
                  </div>
                ))
              ) : (
                <div className="uploaded-file-item">
                  <strong>暂未选择文件</strong>
                  <span>可直接粘贴正文后解析</span>
                </div>
              )}
            </div>

            <div className="module-actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void handleFileAnalyze()}
                disabled={actionLoadingKey === 'file-parse' || actionLoadingKey === 'file-save'}
              >
                {actionLoadingKey === 'file-parse' ? '解析中...' : '解析文件'}
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleFileSave()}
                disabled={actionLoadingKey === 'file-parse' || actionLoadingKey === 'file-save'}
              >
                {actionLoadingKey === 'file-save' ? '保存中...' : '保存到知识库'}
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {fileParsed ? (
              <MockResultPanel
                title="AI 解析结果"
                description="基于当前公司资料正文生成结构化知识库解析结果，可直接保存到知识库。"
                statusLabel="已解析"
                statusTone="green"
                items={fileAnalysisResult ? buildFileParsedItems(fileAnalysisResult) : []}
              />
            ) : (
              <div className="result-placeholder result-placeholder--pink">
                <strong>待解析文件</strong>
                <p>上传 txt / md 文件或直接粘贴资料正文后，点击“解析文件”，这里会展示资料摘要、核心信息、关键词和可复用选题。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 当前真实支持 txt / md 文本文件读取和手动正文粘贴解析；选择 PDF / Word 时会提示暂不支持真实解析。Excel、PPT、扫描版 PDF OCR、多文件向量检索和引用溯源作为后续规划。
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
