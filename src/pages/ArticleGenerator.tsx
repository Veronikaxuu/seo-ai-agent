import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import WorkspaceLayout from '../components/WorkspaceLayout'
import {
  articleLengthOptions,
  articleStyleOptions,
  articleTypeOptions,
  channelOptions,
  knowledgeSourceOptions,
  objectTypeOptions,
  purposeOptions,
  titleModeOptions,
  type ArticlePreviewData,
} from '../data/mockData'
import { generateArticle, type GenerateArticleResponse } from '../lib/aiGeneration'
import type { ArticleDraftDetail } from '../lib/articleGeneration'
import { cleanGeneratedContent, cleanGeneratedParagraphs, cleanGeneratedText } from '../lib/contentFormatters'
import {
  createArticleDraft,
  createArticleTaskTemplate,
  createGeneratedArticle,
} from '../lib/articleGeneration'
import {
  clearArticleGeneratorRecoveryState,
  getArticleGeneratorWorkspace,
  getEditingDraft,
  getEditingTemplate,
  saveArticleGeneratorWorkspace,
  saveRewriteFromGeneratedArticle,
} from '../lib/articleWorkspace'
import { getDataSourceContents, type DataSourceContentItem } from '../lib/dataSources'

type GeneratorForm = {
  taskTitle: string
  selectedSources: string[]
  objectType: string
  objectName: string
  articleTopic: string
  audience: string
  contentBrief: string
  painPoints: string
  sellingPoints: string
  purpose: string
  channel: string
  articleType: string
  articleLength: string
  paragraphCount: number
  titleMode: string
  manualTitle: string
  includeIntro: boolean
  includeToc: boolean
  includeConclusion: boolean
  includeCta: boolean
  style: string
  primaryKeyword: string
  secondaryKeywords: string
  semanticKeywords: string
  longTailKeywords: string
  semanticMode: 'auto' | 'custom'
  longTailMode: 'auto' | 'custom'
}

const initialForm: GeneratorForm = {
  taskTitle: '',
  selectedSources: [],
  objectType: '产品',
  objectName: '',
  articleTopic: '',
  audience: '',
  contentBrief: '',
  painPoints: '',
  sellingPoints: '',
  purpose: 'SEO获客',
  channel: '企业官网',
  articleType: '产品介绍',
  articleLength: '中篇 1000-1500字',
  paragraphCount: 6,
  titleMode: '自动生成',
  manualTitle: '',
  includeIntro: true,
  includeToc: true,
  includeConclusion: true,
  includeCta: true,
  style: '专业可信',
  primaryKeyword: '',
  secondaryKeywords: '',
  semanticKeywords: '',
  longTailKeywords: '',
  semanticMode: 'auto',
  longTailMode: 'auto',
}

const emptyArticlePreview: ArticlePreviewData = {
  seoScore: 0,
  seoState: '',
  seoSummary: '',
  titleTag: '',
  metaDescription: '',
  wordCount: '',
  sections: [],
  cta: '',
}

const articlePreviewLead = 'AI 已根据当前知识来源和内容 Brief 生成文章初稿，可继续优化 SEO 信息或进入智能改写。'

type ToastState = {
  type: 'success' | 'error'
  message: string
}

function splitKeywords(value: string): string[] {
  return value
    .split(/[，,、]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildPreviewBody(articlePreview: ArticlePreviewData): string[] {
  return cleanGeneratedParagraphs(articlePreview.sections.flatMap((section) => section.paragraphs))
}

function buildFullText(articlePreview: ArticlePreviewData, leadText: string): string {
  const blocks = [
    leadText,
    ...articlePreview.sections.flatMap((section) => [section.heading, ...section.paragraphs].filter(Boolean)),
    articlePreview.cta,
  ].filter(Boolean)

  return cleanGeneratedContent(blocks.join('\n\n'))
}

function buildArticleSections(content: string): ArticlePreviewData['sections'] {
  const blocks = cleanGeneratedContent(content)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)

  if (blocks.length === 0) {
    return []
  }

  const sections: ArticlePreviewData['sections'] = []
  let pendingHeading = ''

  blocks.forEach((block, index) => {
    const normalizedBlock = block.replace(/^#{1,6}\s*/, '').trim()
    const isHeadingBlock =
      normalizedBlock.length <= 28 && !/[。！？.!?]/.test(normalizedBlock) && !normalizedBlock.includes('，')

    if (isHeadingBlock) {
      pendingHeading = normalizedBlock
      return
    }

    const paragraphs = normalizedBlock
      .split(/\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)

    sections.push({
      heading: pendingHeading || '',
      paragraphs: paragraphs.length > 0 ? paragraphs : [normalizedBlock],
    })

    pendingHeading = ''

    if (index === blocks.length - 1 && sections.length === 0) {
      sections.push({
        heading: '',
        paragraphs: [normalizedBlock],
      })
    }
  })

  return sections
}

function buildArticlePreviewFromResponse(response: GenerateArticleResponse, includeCta: boolean): ArticlePreviewData {
  const sections = buildArticleSections(response.content)
  const normalizedLength = response.content.replace(/\s+/g, '').length

  return {
    seoScore: response.score,
    seoState: `${response.scoreLabel} / DeepSeek生成结果`,
    seoSummary: cleanGeneratedText(response.summary),
    titleTag: response.seoTitle,
    metaDescription: cleanGeneratedText(response.metaDescription),
    wordCount: `${normalizedLength}字`,
    sections,
    cta: includeCta ? '如需继续优化标题、摘要或多渠道改写，可在保存后进入智能改写中心继续处理。' : '',
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function mergeGeneratorForm(candidate: unknown): GeneratorForm {
  if (!isRecord(candidate)) {
    return initialForm
  }

  return {
    ...initialForm,
    ...candidate,
  } as GeneratorForm
}

function mergeArticlePreview(candidate: unknown): ArticlePreviewData {
  if (!isRecord(candidate)) {
    return emptyArticlePreview
  }

  return {
    ...emptyArticlePreview,
    ...candidate,
  } as ArticlePreviewData
}

function getStringArrayValue(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.map((item) => String(item ?? '').trim()).filter(Boolean)
}

function buildGeneratedResultFromDraft(detail: ArticleDraftDetail): GenerateArticleResponse | null {
  const contentSnapshot = isRecord(detail.contentSnapshot) ? detail.contentSnapshot : {}
  const savedResult = contentSnapshot.generatedResult

  if (isRecord(savedResult)) {
    return savedResult as GenerateArticleResponse
  }

  const keywordGroups = isRecord(contentSnapshot.keywordGroups) ? contentSnapshot.keywordGroups : {}

  return {
    title: detail.title,
    seoTitle: detail.titleTag,
    metaDescription: detail.metaDescription,
    content: cleanGeneratedContent(detail.fullText || detail.previewBody.join('\n\n')),
    primaryKeywords: getStringArrayValue(keywordGroups.primaryKeywords),
    secondaryKeywords: getStringArrayValue(keywordGroups.secondaryKeywords),
    semanticKeywords: getStringArrayValue(keywordGroups.semanticKeywords),
    longTailKeywords: getStringArrayValue(keywordGroups.longTailKeywords),
    score: 80,
    scoreLabel: '草稿恢复',
    summary: detail.summary || detail.seoSummary,
  }
}

function buildWorkspaceStatePayload(params: {
  form: GeneratorForm
  articlePreview: ArticlePreviewData
  templateName: string
  selectedFiles: string[]
  painPointsExpanded: boolean
  sellingPointsExpanded: boolean
  generatedResult: GenerateArticleResponse | null
  lastSavedTemplateId: string | null
  lastSavedDraftId: string | null
  generatedAt: string | null
}) {
  return {
    form: params.form,
    articlePreview: params.articlePreview,
    templateName: params.templateName,
    selectedFiles: params.selectedFiles,
    painPointsExpanded: params.painPointsExpanded,
    sellingPointsExpanded: params.sellingPointsExpanded,
    generatedResult: params.generatedResult,
    lastSavedTemplateId: params.lastSavedTemplateId,
    lastSavedDraftId: params.lastSavedDraftId,
    generatedAt: params.generatedAt,
  }
}

function ArticleGenerator() {
  const [form, setForm] = useState<GeneratorForm>(initialForm)
  const [articlePreview, setArticlePreview] = useState<ArticlePreviewData>(emptyArticlePreview)
  const [saveStatus, setSaveStatus] = useState('已保存')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [templateName, setTemplateName] = useState('产品介绍模板')
  const [fileSearchQuery, setFileSearchQuery] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [painPointsExpanded, setPainPointsExpanded] = useState(false)
  const [sellingPointsExpanded, setSellingPointsExpanded] = useState(false)
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null)
  const [lastSavedTemplateId, setLastSavedTemplateId] = useState<string | null>(null)
  const [lastSavedDraftId, setLastSavedDraftId] = useState<string | null>(null)
  const [sourceContents, setSourceContents] = useState<DataSourceContentItem[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedResult, setGeneratedResult] = useState<GenerateArticleResponse | null>(null)
  const [generatedAt, setGeneratedAt] = useState<string | null>(null)
  const [isBackConfirmOpen, setIsBackConfirmOpen] = useState(false)
  const [hasRestoredWorkspace, setHasRestoredWorkspace] = useState(false)
  const [isWorkspacePersistenceEnabled, setIsWorkspacePersistenceEnabled] = useState(true)

  const linkedSourceCount = form.selectedSources.length
  const generatedTitle =
    generatedResult?.title || (form.titleMode === '手动输入' && form.manualTitle ? form.manualTitle : form.taskTitle || '')
  const previewLeadText = generatedResult?.summary || articlePreviewLead
  const titleLength = articlePreview.titleTag.length
  const metaLength = articlePreview.metaDescription.length
  const hasGeneratedArticleContent =
    generatedResult !== null ||
    articlePreview.sections.length > 0 ||
    Boolean(articlePreview.titleTag.trim()) ||
    Boolean(articlePreview.metaDescription.trim())
  const primaryKeywords = useMemo(
    () => (generatedResult?.primaryKeywords.length ? generatedResult.primaryKeywords : splitKeywords(form.primaryKeyword)),
    [form.primaryKeyword, generatedResult?.primaryKeywords],
  )
  const secondaryKeywords = useMemo(
    () => (generatedResult?.secondaryKeywords.length ? generatedResult.secondaryKeywords : splitKeywords(form.secondaryKeywords)),
    [form.secondaryKeywords, generatedResult?.secondaryKeywords],
  )
  const semanticKeywords = useMemo(
    () => (generatedResult?.semanticKeywords.length ? generatedResult.semanticKeywords : splitKeywords(form.semanticKeywords)),
    [form.semanticKeywords, generatedResult?.semanticKeywords],
  )
  const longTailKeywords = useMemo(
    () => (generatedResult?.longTailKeywords.length ? generatedResult.longTailKeywords : splitKeywords(form.longTailKeywords)),
    [form.longTailKeywords, generatedResult?.longTailKeywords],
  )
  const allKeywords = useMemo(
    () => [...new Set([...primaryKeywords, ...secondaryKeywords, ...semanticKeywords, ...longTailKeywords])],
    [longTailKeywords, primaryKeywords, secondaryKeywords, semanticKeywords],
  )

  useEffect(() => {
    const loadSourceContents = async () => {
      try {
        const rows = await getDataSourceContents()
        setSourceContents(rows)
      } catch (error) {
        const message = error instanceof Error ? error.message : '未知错误'
        showToast(`读取知识来源失败：${message}`, 'error')
      }
    }

    void loadSourceContents()
  }, [])

  const selectedSourceSummary = useMemo(
    () => `已关联 ${linkedSourceCount} 类知识来源，已指定 ${selectedFiles.length} 个特定文件`,
    [linkedSourceCount, selectedFiles.length],
  )

  const updateField = <K extends keyof GeneratorForm>(key: K, value: GeneratorForm[K]) => {
    setSaveStatus('编辑中')
    setToast(null)
    setForm((current) => ({ ...current, [key]: value }))
  }

  const toggleSource = (value: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setForm((current) => ({
      ...current,
      selectedSources: current.selectedSources.includes(value)
        ? current.selectedSources.filter((item) => item !== value)
        : [...current.selectedSources, value],
    }))
  }

  const removeSelectedFile = (fileName: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setSelectedFiles((current) => current.filter((item) => item !== fileName))
  }

  const appendRecommendedKeyword = (keyword: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setForm((current) => {
      const values = current.semanticKeywords
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)

      if (!values.includes(keyword)) {
        values.push(keyword)
      }

      return {
        ...current,
        semanticMode: 'custom',
        semanticKeywords: values.join(', '),
      }
    })
  }

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ type, message })
  }

  const getSelectedSourceContents = () => {
    return sourceContents.filter((source) => {
      const matchesCategory = form.selectedSources.includes(source.source_category)

      if (!matchesCategory) {
        return false
      }

      if (selectedFiles.length === 0) {
        return true
      }

      return selectedFiles.includes(source.name)
    })
  }

  const selectedSourceItems = useMemo(() => getSelectedSourceContents(), [form.selectedSources, selectedFiles, sourceContents])

  const keywordRecommendationTags = useMemo(() => {
    const fromSources = selectedSourceItems.flatMap((source) => source.keywords)
    return [...new Set(fromSources.map((item) => item.trim()).filter(Boolean))].slice(0, 12)
  }, [selectedSourceItems])

  const handleRecommendKeywords = () => {
    if (keywordRecommendationTags.length > 0) {
      showToast('已从已选知识来源提取关键词，可点击下方标签添加。')
      return
    }

    showToast('请选择知识来源或填写 Brief 后再推荐关键词。', 'error')
  }

  const hasWorkspaceChanges = useMemo(() => {
    return (
      JSON.stringify(form) !== JSON.stringify(initialForm) ||
      JSON.stringify(articlePreview) !== JSON.stringify(emptyArticlePreview) ||
      selectedFiles.length > 0 ||
      generatedResult !== null ||
      generatedAt !== null
    )
  }, [articlePreview, form, generatedAt, generatedResult, selectedFiles])

  useEffect(() => {
    const editingDraft = getEditingDraft()
    const editingTemplate = getEditingTemplate()
    const savedWorkspace = getArticleGeneratorWorkspace()

    if (editingDraft?.route === 'article-generator') {
      const restoredForm = mergeGeneratorForm(editingDraft.draft.settingsSnapshot.fullForm)
      const restoredPreview = mergeArticlePreview(editingDraft.draft.contentSnapshot.articlePreview)
      const restoredResult = buildGeneratedResultFromDraft(editingDraft.draft)

      setForm(restoredForm)
      setArticlePreview(restoredPreview)
      setTemplateName(editingDraft.draft.title)
      setSelectedFiles(getStringArrayValue(editingDraft.draft.settingsSnapshot.selectedFiles))
      setPainPointsExpanded(Boolean(restoredForm.painPoints))
      setSellingPointsExpanded(Boolean(restoredForm.sellingPoints))
      setGeneratedResult(restoredResult)
      setGeneratedAt(new Date().toISOString())
      setLastSavedDraftId(editingDraft.draft.id)
      setSaveStatus('已恢复')
      setHasRestoredWorkspace(true)
      showToast('已恢复任务中心中的文章草稿，可继续编辑。')
      return
    }

    if (editingTemplate?.route === 'article-generator') {
      const restoredForm = mergeGeneratorForm(editingTemplate.template.formSnapshot.fullForm)

      setForm(restoredForm)
      setArticlePreview(emptyArticlePreview)
      setTemplateName(editingTemplate.template.templateName)
      setSelectedFiles(getStringArrayValue(editingTemplate.template.formSnapshot.selectedFiles))
      setPainPointsExpanded(Boolean(restoredForm.painPoints))
      setSellingPointsExpanded(Boolean(restoredForm.sellingPoints))
      setGeneratedResult(null)
      setGeneratedAt(null)
      setLastSavedTemplateId(editingTemplate.template.id)
      setSaveStatus('已恢复')
      setHasRestoredWorkspace(true)
      showToast('已恢复任务模板配置，可继续生成文章。')
      return
    }

    if (savedWorkspace) {
      setForm(mergeGeneratorForm(savedWorkspace.form))
      setArticlePreview(mergeArticlePreview(savedWorkspace.articlePreview))
      setTemplateName(savedWorkspace.templateName || '产品介绍模板')
      setSelectedFiles(savedWorkspace.selectedFiles ?? [])
      setPainPointsExpanded(Boolean(savedWorkspace.painPointsExpanded))
      setSellingPointsExpanded(Boolean(savedWorkspace.sellingPointsExpanded))
      setGeneratedResult(savedWorkspace.generatedResult ?? null)
      setGeneratedAt(savedWorkspace.generatedAt ?? null)
      setLastSavedTemplateId(savedWorkspace.lastSavedTemplateId ?? null)
      setLastSavedDraftId(savedWorkspace.lastSavedDraftId ?? null)
      setSaveStatus('已恢复')
      setHasRestoredWorkspace(true)
      showToast('已恢复上次保留的文章生成内容。')
    }
  }, [])

  useEffect(() => {
    if (!isWorkspacePersistenceEnabled) {
      return
    }

    if (!hasRestoredWorkspace && !hasWorkspaceChanges) {
      return
    }

    saveArticleGeneratorWorkspace(
      buildWorkspaceStatePayload({
        form,
        articlePreview,
        templateName,
        selectedFiles,
        painPointsExpanded,
        sellingPointsExpanded,
        generatedResult,
        lastSavedTemplateId,
        lastSavedDraftId,
        generatedAt,
      }),
    )
  }, [
    articlePreview,
    form,
    generatedAt,
    generatedResult,
    hasRestoredWorkspace,
    hasWorkspaceChanges,
    isWorkspacePersistenceEnabled,
    lastSavedDraftId,
    lastSavedTemplateId,
    painPointsExpanded,
    selectedFiles,
    sellingPointsExpanded,
    templateName,
  ])

  const navigateAwayFromWorkspace = () => {
    window.location.hash = 'dashboard'
  }

  const handleBackClick = () => {
    if (hasWorkspaceChanges) {
      setIsBackConfirmOpen(true)
      return
    }

    navigateAwayFromWorkspace()
  }

  const handleKeepWorkspaceAndLeave = () => {
    saveArticleGeneratorWorkspace(
      buildWorkspaceStatePayload({
        form,
        articlePreview,
        templateName,
        selectedFiles,
        painPointsExpanded,
        sellingPointsExpanded,
        generatedResult,
        lastSavedTemplateId,
        lastSavedDraftId,
        generatedAt,
      }),
    )
    setIsBackConfirmOpen(false)
    navigateAwayFromWorkspace()
  }

  const handleDiscardWorkspaceAndLeave = () => {
    setIsWorkspacePersistenceEnabled(false)
    clearArticleGeneratorRecoveryState()
    setForm(initialForm)
    setArticlePreview(emptyArticlePreview)
    setTemplateName('产品介绍模板')
    setFileSearchQuery('')
    setSelectedFiles([])
    setPainPointsExpanded(false)
    setSellingPointsExpanded(false)
    setGeneratedResult(null)
    setGeneratedAt(null)
    setLastSavedTemplateId(null)
    setLastSavedDraftId(null)
    setToast(null)
    setSaveStatus('已保存')
    setHasRestoredWorkspace(false)
    setIsBackConfirmOpen(false)
    navigateAwayFromWorkspace()
  }

  const settingsSnapshot = {
    taskTitle: form.taskTitle,
    sourceCategories: form.selectedSources,
    selectedFiles,
    briefConfig: {
      objectType: form.objectType,
      objectName: form.objectName,
      articleTopic: form.articleTopic,
      audience: form.audience,
      contentBrief: form.contentBrief,
      painPoints: form.painPoints,
      sellingPoints: form.sellingPoints,
      purpose: form.purpose,
      channel: form.channel,
    },
    articleConfig: {
      articleType: form.articleType,
      articleLength: form.articleLength,
      paragraphCount: form.paragraphCount,
      titleMode: form.titleMode,
      manualTitle: form.manualTitle,
      includeIntro: form.includeIntro,
      includeToc: form.includeToc,
      includeConclusion: form.includeConclusion,
      includeCta: form.includeCta,
      style: form.style,
    },
    seoConfig: {
      primaryKeywords,
      secondaryKeywords,
      semanticKeywords,
      longTailKeywords,
      semanticMode: form.semanticMode,
      longTailMode: form.longTailMode,
    },
    fullForm: form,
  }

  const cleanedPreviewBody = buildPreviewBody(articlePreview)
  const cleanedSummary = cleanGeneratedText(articlePreview.seoSummary)
  const cleanedMetaDescription = cleanGeneratedText(articlePreview.metaDescription)
  const cleanedFullText = buildFullText(articlePreview, previewLeadText)
  const cleanedBodySections = articlePreview.sections
    .map((section) => ({
      heading: cleanGeneratedText(section.heading),
      paragraphs: cleanGeneratedParagraphs(section.paragraphs),
    }))
    .filter((section) => section.heading || section.paragraphs.length > 0)

  const contentSnapshot = {
    title: generatedTitle,
    sourceCategories: form.selectedSources,
    selectedFiles,
    articleLead: previewLeadText,
    articlePreview,
    generatedResult,
    keywordGroups: {
      primaryKeywords,
      secondaryKeywords,
      semanticKeywords,
      longTailKeywords,
    },
    allKeywords,
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    setSaveStatus('生成中')
    showToast('正在调用本地 AI 服务生成文章，请稍候。')

    try {
      const filteredSources = getSelectedSourceContents()

      const response = await generateArticle({
        articleTopic: form.articleTopic,
        articleType: form.articleType,
        targetAudience: form.audience,
        contentBrief: form.contentBrief,
        painPoints: form.painPoints,
        sellingPoints: form.sellingPoints,
        primaryKeywords: splitKeywords(form.primaryKeyword),
        secondaryKeywords: splitKeywords(form.secondaryKeywords),
        semanticKeywords: splitKeywords(form.semanticKeywords),
        longTailKeywords: splitKeywords(form.longTailKeywords),
        selectedSources: filteredSources,
        articleLength: form.articleLength,
        tone: form.style,
        structureOptions: {
          includeIntro: form.includeIntro,
          includeToc: form.includeToc,
          includeConclusion: form.includeConclusion,
          includeCta: form.includeCta,
        },
      })

      setGeneratedResult(response)
      setArticlePreview(buildArticlePreviewFromResponse(response, form.includeCta))
      setGeneratedAt(new Date().toISOString())
      setForm((current) => ({
        ...current,
        primaryKeyword: response.primaryKeywords.join(', '),
        secondaryKeywords: response.secondaryKeywords.join(', '),
        semanticKeywords: response.semanticKeywords.join(', '),
        longTailKeywords: response.longTailKeywords.join(', '),
      }))
      setSaveStatus('已保存')
      showToast('文章已生成')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setSaveStatus('编辑中')
      showToast(`生成文章失败：${message}`, 'error')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveDraft = async () => {
    if (!hasGeneratedArticleContent) {
      showToast('请先生成文章，再保存为草稿。', 'error')
      return
    }

    setActionLoadingKey('draft')

    try {
      const draft = await createArticleDraft({
        title: generatedTitle,
        articleType: form.articleType,
        taskTemplateId: lastSavedTemplateId,
        titleTag: articlePreview.titleTag,
        metaDescription: cleanedMetaDescription,
        summary: cleanedSummary,
        previewBody: cleanedPreviewBody,
        fullText: cleanedFullText,
        seoScore: articlePreview.seoScore,
        seoState: articlePreview.seoState,
        seoSummary: cleanedSummary,
        settingsSnapshot,
        contentSnapshot,
      })

      setLastSavedDraftId(draft.id)
      setSaveStatus('已保存')
      showToast('已保存为草稿，可在任务中心继续编辑。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`保存草稿失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      showToast('请输入任务模板名称。', 'error')
      return
    }

    setActionLoadingKey('template')

    try {
      const template = await createArticleTaskTemplate({
        templateName: templateName.trim(),
        articleType: form.articleType,
        purpose: form.purpose,
        channel: form.channel,
        selectedSourceCategories: form.selectedSources,
        selectedSourceIds: [],
        formSnapshot: {
          ...settingsSnapshot,
          templateName: templateName.trim(),
        },
        notes: selectedFiles.length > 0 ? `已指定文件：${selectedFiles.join('、')}` : null,
      })

      setLastSavedTemplateId(template.id)
      setSaveStatus('已保存')
      showToast('已保存为任务模板，可在任务中心查看')
      setIsTemplateModalOpen(false)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`保存任务模板失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleFormalSave = async () => {
    if (!hasGeneratedArticleContent) {
      showToast('请先生成文章，再正式保存。', 'error')
      return
    }

    setActionLoadingKey('article')

    try {
      await createGeneratedArticle({
        title: generatedTitle,
        articleType: form.articleType,
        keywords: allKeywords,
        titleTag: articlePreview.titleTag,
        metaDescription: cleanedMetaDescription,
        summary: cleanedSummary,
        previewBody: cleanedPreviewBody,
        bodySections: cleanedBodySections,
        fullText: cleanedFullText,
        seoScore: articlePreview.seoScore,
        seoState: articlePreview.seoState,
        seoSummary: cleanedSummary,
        sourceDraftId: lastSavedDraftId,
        contentSnapshot,
      })

      setSaveStatus('已保存')
      showToast('文章已正式保存，可在内容生成记录中查看。')
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      showToast(`正式保存文章失败：${message}`, 'error')
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleCopyFullText = async () => {
    if (!hasGeneratedArticleContent) {
      showToast('请先生成文章，再复制全文。', 'error')
      return
    }

    const fullText = cleanGeneratedContent(
      [...articlePreview.sections.flatMap((section) => [section.heading, ...section.paragraphs]), articlePreview.cta]
        .filter(Boolean)
        .join('\n\n'),
    )

    try {
      await navigator.clipboard.writeText(fullText)
    } catch {
      // Ignore clipboard errors in the mock demo and still show success feedback.
    }

    showToast('已复制全文。')
  }

  const handleGoToRewriteCenter = () => {
    if (generatedResult) {
      const selectedSourceIds = getSelectedSourceContents().map((source) => source.id)

      saveRewriteFromGeneratedArticle({
        title: generatedTitle,
        content: cleanedFullText,
        article_type: form.articleType,
        seo_title: articlePreview.titleTag,
        meta_description: cleanedMetaDescription,
        primary_keywords: primaryKeywords,
        secondary_keywords: secondaryKeywords,
        semantic_keywords: semanticKeywords,
        long_tail_keywords: longTailKeywords,
        rank_score: articlePreview.seoScore,
        source_ids: selectedSourceIds,
        from: 'article_generator',
        savedAt: generatedAt || new Date().toISOString(),
      })
    }

    window.location.hash = 'rewrite-center'
  }

  const leftPanel = (
    <div className="workspace-stack">
      <SectionCard
        title="选择知识来源"
        description="前面“数据源管理”模块上传或抓取的所有资料，会被系统自动归入以下 4 类；勾选某一类，即代表选择该类别下的所有文件作为本次文章生成的知识来源。"
      >
        <div className="control-stack">
          <label className="field field--full">
            <span>搜索特定文件</span>
            <input
              value={fileSearchQuery}
              placeholder="搜索特定文件 / 产品资料 / 行业文章"
              onChange={(event) => setFileSearchQuery(event.target.value)}
            />
          </label>

          <div className="checkbox-panel">
            {knowledgeSourceOptions.map((item) => (
              <label
                key={item.label}
                className={`option-card ${form.selectedSources.includes(item.label) ? 'option-card--selected' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={form.selectedSources.includes(item.label)}
                  onChange={() => toggleSource(item.label)}
                />
                <div>
                  <strong>{item.label}</strong>
                  <span>{item.description}</span>
                </div>
              </label>
            ))}
          </div>

          {selectedFiles.length > 0 ? (
            <div className="selected-files">
              <div className="field__row">
                <span>已选择特定文件</span>
              </div>
              <div className="chip-group">
                {selectedFiles.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="chip chip--dismissable"
                    onClick={() => removeSelectedFile(item)}
                  >
                    {item}
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="inline-note">{selectedSourceSummary}</div>
        </div>
      </SectionCard>

      <SectionCard title="内容 Brief 设置" description="定义文章对象、受众与业务目标，生成更贴近场景的内容。">
        <div className="form-grid">
          <label className="field">
            <span>生成对象类型</span>
            <select value={form.objectType} onChange={(event) => updateField('objectType', event.target.value)}>
              {objectTypeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>具体对象名称</span>
            <input
              value={form.objectName}
              placeholder="请输入产品、服务、品牌或主题名称"
              onChange={(event) => updateField('objectName', event.target.value)}
            />
          </label>

          <label className="field field--full">
            <span>文章主题</span>
            <input
              value={form.articleTopic}
              placeholder="请输入本次希望生成的文章主题"
              onChange={(event) => {
                updateField('articleTopic', event.target.value)
                updateField('taskTitle', event.target.value)
              }}
            />
          </label>

          <label className="field field--full">
            <span>目标受众</span>
            <textarea
              rows={3}
              value={form.audience}
              placeholder="请输入文章面向的人群或业务对象"
              onChange={(event) => updateField('audience', event.target.value)}
            />
          </label>

          <label className="field field--full">
            <span>内容 Brief</span>
            <textarea
              rows={3}
              value={form.contentBrief}
              placeholder="请输入本次内容希望达成的目标，例如获取搜索流量、产品转化、品牌教育"
              onChange={(event) => updateField('contentBrief', event.target.value)}
            />
            <small className="field__hint">
              简单描述你希望这篇文章大致写什么，AI 会结合知识来源和 SEO 策略生成文章。
            </small>
          </label>

          <div className="field field--full">
            <button
              type="button"
              className="collapsible-trigger"
              onClick={() => setPainPointsExpanded((current) => !current)}
              aria-expanded={painPointsExpanded}
            >
              <span>用户痛点（可选）</span>
              <span className={`collapsible-trigger__icon ${painPointsExpanded ? 'collapsible-trigger__icon--open' : ''}`}>
                ▾
              </span>
            </button>
            {painPointsExpanded ? (
              <textarea
                rows={3}
                value={form.painPoints}
                placeholder="请输入目标用户当前面临的问题或疑虑"
                onChange={(event) => updateField('painPoints', event.target.value)}
              />
            ) : null}
          </div>

          <div className="field field--full">
            <button
              type="button"
              className="collapsible-trigger"
              onClick={() => setSellingPointsExpanded((current) => !current)}
              aria-expanded={sellingPointsExpanded}
            >
              <span>重点卖点（可选）</span>
              <span className={`collapsible-trigger__icon ${sellingPointsExpanded ? 'collapsible-trigger__icon--open' : ''}`}>
                ▾
              </span>
            </button>
            {sellingPointsExpanded ? (
              <textarea
                rows={3}
                value={form.sellingPoints}
                placeholder="请输入产品或服务最需要突出的卖点"
                onChange={(event) => updateField('sellingPoints', event.target.value)}
              />
            ) : null}
          </div>

          <label className="field">
            <span>生成目的</span>
            <select value={form.purpose} onChange={(event) => updateField('purpose', event.target.value)}>
              {purposeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>目标渠道</span>
            <select value={form.channel} onChange={(event) => updateField('channel', event.target.value)}>
              {channelOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </SectionCard>

      <SectionCard title="文章类型与生成规则" description="控制内容结构、篇幅与表达风格。">
        <div className="form-grid">
          <label className="field">
            <span>文章类型</span>
            <select value={form.articleType} onChange={(event) => updateField('articleType', event.target.value)}>
              {articleTypeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>文章长度</span>
            <select value={form.articleLength} onChange={(event) => updateField('articleLength', event.target.value)}>
              {articleLengthOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>段落数量</span>
            <input
              type="number"
              min={3}
              max={12}
              value={form.paragraphCount}
              onChange={(event) => updateField('paragraphCount', Number(event.target.value))}
            />
          </label>

          <label className="field">
            <span>标题生成方式</span>
            <select value={form.titleMode} onChange={(event) => updateField('titleMode', event.target.value)}>
              {titleModeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          {form.titleMode === '手动输入' ? (
            <label className="field field--full">
              <span>手动标题</span>
              <input
                value={form.manualTitle}
                placeholder="请输入希望直接使用的文章标题"
                onChange={(event) => updateField('manualTitle', event.target.value)}
              />
            </label>
          ) : null}

          <div className="field field--full">
            <span>内容结构</span>
            <div className="compact-toggle-group">
              <button
                type="button"
                className={`compact-toggle ${form.includeIntro ? 'compact-toggle--active' : ''}`}
                aria-pressed={form.includeIntro}
                onClick={() => updateField('includeIntro', !form.includeIntro)}
              >
                引言
              </button>
              <button
                type="button"
                className={`compact-toggle ${form.includeToc ? 'compact-toggle--active' : ''}`}
                aria-pressed={form.includeToc}
                onClick={() => updateField('includeToc', !form.includeToc)}
              >
                目录
              </button>
              <button
                type="button"
                className={`compact-toggle ${form.includeConclusion ? 'compact-toggle--active' : ''}`}
                aria-pressed={form.includeConclusion}
                onClick={() => updateField('includeConclusion', !form.includeConclusion)}
              >
                结论
              </button>
              <button
                type="button"
                className={`compact-toggle ${form.includeCta ? 'compact-toggle--active' : ''}`}
                aria-pressed={form.includeCta}
                onClick={() => updateField('includeCta', !form.includeCta)}
              >
                CTA
              </button>
            </div>
          </div>

          <label className="field field--full">
            <span>文章风格</span>
            <select value={form.style} onChange={(event) => updateField('style', event.target.value)}>
              {articleStyleOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </SectionCard>

      <SectionCard title="SEO关键词策略" description="用主关键词、语义词和长尾词补齐搜索意图。">
        <div className="form-grid">
          <label className="field field--full">
            <span>主关键词</span>
            <input
              value={form.primaryKeyword}
                placeholder="请输入 1-3 个主要 SEO 关键词"
              onChange={(event) => updateField('primaryKeyword', event.target.value)}
            />
          </label>
          <label className="field field--full">
            <span>次核心关键词</span>
            <textarea
              rows={2}
              value={form.secondaryKeywords}
              placeholder="请输入补充关键词，可用逗号分隔"
              onChange={(event) => updateField('secondaryKeywords', event.target.value)}
            />
          </label>
          <div className="field field--full">
            <div className="field__row">
              <span>语义扩展词</span>
              <div className="mode-switch">
                <button
                  type="button"
                  className={`mode-switch__item ${form.semanticMode === 'auto' ? 'mode-switch__item--active' : ''}`}
                  onClick={() => updateField('semanticMode', 'auto')}
                >
                  自动补充
                </button>
                <button
                  type="button"
                  className={`mode-switch__item ${form.semanticMode === 'custom' ? 'mode-switch__item--active' : ''}`}
                  onClick={() => updateField('semanticMode', 'custom')}
                >
                  自定义
                </button>
              </div>
            </div>
            {form.semanticMode === 'auto' ? (
              <textarea rows={2} disabled value="AI 将结合主关键词、知识来源与已选特定文件自动补充语义扩展词" />
            ) : (
              <textarea
                rows={2}
                value={form.semanticKeywords}
                placeholder="请输入相关语义词，或留空由 AI 生成时补充"
                onChange={(event) => updateField('semanticKeywords', event.target.value)}
              />
            )}
          </div>
          <div className="field field--full">
            <div className="field__row">
              <span>长尾关键词</span>
              <div className="mode-switch">
                <button
                  type="button"
                  className={`mode-switch__item ${form.longTailMode === 'auto' ? 'mode-switch__item--active' : ''}`}
                  onClick={() => updateField('longTailMode', 'auto')}
                >
                  自动补充
                </button>
                <button
                  type="button"
                  className={`mode-switch__item ${form.longTailMode === 'custom' ? 'mode-switch__item--active' : ''}`}
                  onClick={() => updateField('longTailMode', 'custom')}
                >
                  自定义
                </button>
              </div>
            </div>
            {form.longTailMode === 'auto' ? (
              <textarea rows={2} disabled value="AI 将结合搜索意图、产品词与内容 Brief 自动补充长尾关键词" />
            ) : (
              <textarea
                rows={2}
                value={form.longTailKeywords}
                placeholder="请输入长尾搜索词，或留空由 AI 生成时补充"
                onChange={(event) => updateField('longTailKeywords', event.target.value)}
              />
            )}
          </div>
          <div className="field field--full">
            <div className="field__row">
              <span>AI 推荐关键词</span>
              <button type="button" className="button button--secondary button--small" onClick={handleRecommendKeywords}>
                AI 推荐关键词
              </button>
            </div>
            {keywordRecommendationTags.length > 0 ? (
              <div className="chip-group">
                {keywordRecommendationTags.map((item) => (
                  <button key={item} type="button" className="chip" onClick={() => appendRecommendedKeyword(item)}>
                    {item}
                  </button>
                ))}
              </div>
            ) : (
              <div className="inline-note">选择知识来源或填写 Brief 后，可推荐关键词。</div>
            )}
          </div>
        </div>
      </SectionCard>

      <div className="workspace-action-bar">
        <button type="button" className="button button--primary" onClick={() => void handleGenerate()} disabled={isGenerating}>
          {isGenerating ? '生成中...' : '生成文章'}
        </button>
        <button type="button" className="button button--secondary" onClick={() => setIsTemplateModalOpen(true)}>
          保存任务模板
        </button>
      </div>
      {isGenerating ? <div className="inline-note">正在调用本地 DeepSeek 服务生成文章，请稍候，当前配置不会被清空。</div> : null}
    </div>
  )

  const rightPanel = (
    <div className="workspace-stack">
      {toast ? (
        <div className={`toast-message ${toast.type === 'error' ? 'toast-message--error' : 'toast-message--success'}`}>
          {toast.message}
        </div>
      ) : null}

      <SectionCard
        title="SEO 评分"
        description={hasGeneratedArticleContent ? articlePreview.seoSummary : '生成文章后将显示 SEO 评分、诊断摘要和优化建议。'}
        aside={
          hasGeneratedArticleContent ? (
            <span className="score-pill">{articlePreview.seoScore}% {generatedResult?.scoreLabel || '良好'}</span>
          ) : null
        }
      >
        {hasGeneratedArticleContent ? (
          <div className="seo-score-panel" />
        ) : (
          <div className="task-center-empty">
            <strong>待生成 SEO 信息</strong>
            <p>请先生成文章，系统会基于当前结果展示评分、摘要和优化建议。</p>
          </div>
        )}
      </SectionCard>

      <SectionCard title="SEO 信息" description="编辑 Title Tag 和 Meta Description，模拟上线前优化流程。">
        {hasGeneratedArticleContent ? (
          <div className="form-grid">
            <label className="field field--full">
              <div className="field__row">
                <span>Title Tag</span>
                <span>{titleLength}/60</span>
              </div>
              <input
                value={articlePreview.titleTag}
                onChange={(event) => setArticlePreview((current) => ({ ...current, titleTag: event.target.value }))}
              />
            </label>
            <label className="field field--full">
              <div className="field__row">
                <span>Meta Description</span>
                <span>{metaLength}/150</span>
              </div>
              <textarea
                rows={3}
                value={articlePreview.metaDescription}
                onChange={(event) =>
                  setArticlePreview((current) => ({ ...current, metaDescription: event.target.value }))
                }
              />
            </label>
          </div>
        ) : (
          <div className="task-center-empty">
            <strong>待生成 SEO 信息</strong>
            <p>请先在左侧填写内容参数并生成文章，生成后可在这里编辑 Title Tag 和 Meta Description。</p>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="文章预览"
        description={hasGeneratedArticleContent ? `当前任务：${generatedTitle} · 预计字数 ${articlePreview.wordCount}` : '待生成文章'}
        aside={
          <div className="inline-actions">
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={() => void handleSaveDraft()}
              disabled={actionLoadingKey === 'draft'}
            >
              {actionLoadingKey === 'draft' ? '保存中...' : '保存为草稿'}
            </button>
            <button
              type="button"
              className="button button--primary button--small"
              onClick={() => void handleFormalSave()}
              disabled={actionLoadingKey === 'article'}
            >
              {actionLoadingKey === 'article' ? '保存中...' : '正式保存文章'}
            </button>
            <button type="button" className="button button--secondary button--small" onClick={handleGoToRewriteCenter}>
              进入智能改写
            </button>
          </div>
        }
      >
        {hasGeneratedArticleContent ? (
          <>
            <article className="article-preview">
              <h1>{generatedTitle}</h1>
              <p className="article-preview__lead">
                {previewLeadText}
              </p>
              {articlePreview.sections.map((section) => (
                <section key={`${section.heading}-${section.paragraphs.join('-')}`} className="article-preview__section">
                  {section.heading ? <h2>{section.heading}</h2> : null}
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </section>
              ))}
              <div className="article-preview__cta">
                <strong>下一步建议</strong>
                <p>{articlePreview.cta}</p>
              </div>
            </article>

            <div className="preview-toolbar">
              <button type="button" className="button button--secondary button--small" onClick={handleCopyFullText}>
                复制全文
              </button>
            </div>
          </>
        ) : (
          <div className="task-center-empty">
            <strong>待生成文章</strong>
            <p>请先在左侧选择知识来源并填写内容 Brief，点击「生成文章」后，AI 生成结果将在这里展示。</p>
          </div>
        )}
      </SectionCard>
    </div>
  )

  return (
    <>
      <WorkspaceLayout
        title={form.taskTitle || 'AI文章生成'}
        subtitle="工作台模式：左侧配置文章参数与知识来源，右侧展示当前生成结果与后续可编辑信息。"
        statusLabel={saveStatus}
        onBackClick={handleBackClick}
        pageHeader={{
          className: 'workspace-title-banner--article-generator',
          eyebrow: 'ARTICLE GENERATOR',
          title: 'AI文章生成',
          description: '选择知识来源、填写内容 Brief 和 SEO 策略，生成适合官网发布的 SEO 文章。',
        }}
        left={leftPanel}
        right={rightPanel}
      />

      {isTemplateModalOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsTemplateModalOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-template-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="save-template-title">保存任务模板</h2>
                <p>将当前知识来源、内容 Brief、文章规则和 SEO 策略保存为可复用模板，后续可在任务中心继续使用。</p>
              </div>
            </div>
            <label className="field field--full">
              <span>任务模板名称</span>
              <input
                value={templateName}
                placeholder="例如：产品介绍模板"
                onChange={(event) => setTemplateName(event.target.value)}
              />
            </label>
            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setIsTemplateModalOpen(false)}>
                取消
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void handleSaveTemplate()}
                disabled={actionLoadingKey === 'template'}
              >
                {actionLoadingKey === 'template' ? '保存中...' : '确认保存'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isBackConfirmOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsBackConfirmOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="article-generator-back-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="article-generator-back-title">是否保留当前文章生成内容？</h2>
                <p>保留后，下次回到 AI文章生成页面会恢复当前填写内容和生成结果；不保留则清空本次未保存内容。</p>
              </div>
            </div>
            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setIsBackConfirmOpen(false)}>
                取消
              </button>
              <button type="button" className="button button--secondary" onClick={handleDiscardWorkspaceAndLeave}>
                不保留
              </button>
              <button type="button" className="button button--primary" onClick={handleKeepWorkspaceAndLeave}>
                保留
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default ArticleGenerator
