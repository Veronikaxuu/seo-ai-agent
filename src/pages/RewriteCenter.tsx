import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import WorkspaceLayout from '../components/WorkspaceLayout'
import {
  articleStyleOptions,
  optimizeGoalOptions,
  repurposeChannelOptions,
  repurposeOutputOptions,
  repurposeToneOptions,
  rewriteStrengthOptions,
  wordAdjustOptions,
  type RewriteResult,
} from '../data/mockData'
import {
  createArticleDraft,
  createGeneratedArticle,
  getGeneratedArticles,
  type ArticleDraftDetail,
  type GeneratedArticleListItem,
} from '../lib/articleGeneration'
import {
  clearRewriteCenterRecoveryState,
  getEditingDraft,
  getRewriteFromGeneratedArticle,
  getRewriteWorkspace,
  saveRewriteWorkspace,
  type RewriteFromGeneratedArticlePayload,
} from '../lib/articleWorkspace'
import { rewriteArticle, type RewriteArticleResponse } from '../lib/aiRewrite'

type RewriteTab = 'optimize' | 'repurpose'

type OptimizeForm = {
  articleSearch: string
  originalContent: string
  requestDescription: string
  goals: string[]
  strength: string
  style: string
  seoKeywords: string
  wordAdjust: string
}

type RepurposeForm = {
  articleSearch: string
  originalContent: string
  requestDescription: string
  channel: string
  output: string
  audience: string
  tone: string
  keepKeywords: string
}

type RewriteViewResult = RewriteResult & {
  content: string
  primaryKeywords: string[]
  secondaryKeywords: string[]
  score: number
  scoreLabel: string
}

const initialOptimizeForm: OptimizeForm = {
  articleSearch: '',
  originalContent: '',
  requestDescription: '',
  goals: ['提升专业度', '增强 SEO 关键词覆盖', '优化标题和摘要'],
  strength: '中度',
  style: '专业可信',
  seoKeywords: '',
  wordAdjust: '保持',
}

const initialRepurposeForm: RepurposeForm = {
  articleSearch: '',
  originalContent: '',
  requestDescription: '',
  channel: '',
  output: '',
  audience: '',
  tone: '专业',
  keepKeywords: '',
}

type ToastState = {
  type: 'success' | 'error'
  message: string
}

type RewriteSourceArticle = Pick<
  GeneratedArticleListItem,
  'title' | 'articleType' | 'keywords' | 'savedAt' | 'titleTag' | 'metaDescription' | 'summary' | 'previewBody' | 'fullText'
>

function splitKeywords(value: string): string[] {
  return value
    .split(/[，,、]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildRewriteFullText(result: RewriteResult): string {
  if ('content' in result && typeof result.content === 'string' && result.content.trim()) {
    return [result.title, result.summary, result.content].filter(Boolean).join('\n\n')
  }

  return [result.title, result.summary, ...result.body].join('\n\n')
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

type EditingDraftRecovery = {
  title?: string
  content?: string
  article_type?: string | null
  primary_keywords?: string[]
  secondary_keywords?: string[]
  semantic_keywords?: string[]
  long_tail_keywords?: string[]
}

function mergeOptimizeForm(candidate: unknown): OptimizeForm {
  if (!isRecord(candidate)) {
    return initialOptimizeForm
  }

  return {
    ...initialOptimizeForm,
    ...candidate,
  } as OptimizeForm
}

function mergeRepurposeForm(candidate: unknown): RepurposeForm {
  if (!isRecord(candidate)) {
    return initialRepurposeForm
  }

  return {
    ...initialRepurposeForm,
    ...candidate,
  } as RepurposeForm
}

function buildRewritePreviewBody(content: string): string[] {
  return content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
}

function buildRewriteContent(result: RewriteResult): string {
  return result.body.join('\n\n')
}

function normalizeRewriteViewResult(candidate: unknown): RewriteViewResult | null {
  if (!isRecord(candidate)) {
    return null
  }

  const title = String(candidate.title ?? '').trim()
  const summary = String(candidate.summary ?? '').trim()
  const body = Array.isArray(candidate.body) ? candidate.body.map((item) => String(item ?? '').trim()).filter(Boolean) : []
  const keywordTips = Array.isArray(candidate.keywordTips)
    ? candidate.keywordTips.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []
  const channelAdvice = Array.isArray(candidate.channelAdvice)
    ? candidate.channelAdvice.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []
  const content =
    typeof candidate.content === 'string' && candidate.content.trim()
      ? candidate.content.trim()
      : buildRewriteContent({
          title,
          summary,
          body,
          keywordTips,
          channelAdvice,
        })
  const primaryKeywords = Array.isArray(candidate.primaryKeywords)
    ? candidate.primaryKeywords.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []
  const secondaryKeywords = Array.isArray(candidate.secondaryKeywords)
    ? candidate.secondaryKeywords.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []
  const score = Number.isFinite(Number(candidate.score)) ? Math.round(Number(candidate.score)) : 0
  const scoreLabel = String(candidate.scoreLabel ?? '').trim()

  return {
    title,
    summary,
    body: body.length > 0 ? body : buildRewritePreviewBody(content),
    keywordTips,
    channelAdvice,
    content,
    primaryKeywords,
    secondaryKeywords,
    score,
    scoreLabel,
  }
}

function restoreRewriteResult(detail: ArticleDraftDetail): RewriteViewResult {
  const contentSnapshot = isRecord(detail.contentSnapshot) ? detail.contentSnapshot : {}
  const savedResult = contentSnapshot.rewriteResult

  if (isRecord(savedResult)) {
    const normalizedSavedResult = normalizeRewriteViewResult(savedResult)

    if (normalizedSavedResult) {
      return normalizedSavedResult
    }
  }

  return {
    title: detail.title,
    summary: detail.summary || detail.seoSummary || detail.metaDescription,
    body: detail.previewBody.length > 0 ? detail.previewBody : [detail.fullText].filter(Boolean),
    keywordTips: splitKeywords(detail.metaDescription).slice(0, 3),
    channelAdvice: splitKeywords(detail.metaDescription).slice(0, 3),
    content: detail.fullText || detail.previewBody.join('\n\n'),
    primaryKeywords:
      isRecord(detail.contentSnapshot) && Array.isArray(detail.contentSnapshot.primaryKeywords)
        ? detail.contentSnapshot.primaryKeywords.map((item) => String(item ?? '').trim()).filter(Boolean)
        : [],
    secondaryKeywords:
      isRecord(detail.contentSnapshot) && Array.isArray(detail.contentSnapshot.secondaryKeywords)
        ? detail.contentSnapshot.secondaryKeywords.map((item) => String(item ?? '').trim()).filter(Boolean)
        : [],
    score: 0,
    scoreLabel: '',
  }
}

function buildRewriteResultFromSourceArticle(article: RewriteSourceArticle): RewriteViewResult {
  const previewBody = article.previewBody.length > 0 ? article.previewBody : buildRewritePreviewBody(article.fullText)
  const normalizedBody = previewBody.filter((paragraph) => paragraph !== article.title)
  const keywordTips =
    article.keywords.length > 0 ? article.keywords.slice(0, 4) : splitKeywords(article.metaDescription).slice(0, 4)

  return {
    title: article.title,
    summary: article.summary || article.metaDescription || normalizedBody[0] || '',
    body: normalizedBody.length > 0 ? normalizedBody : [article.fullText].filter(Boolean),
    keywordTips,
    channelAdvice: [
      `当前文章类型：${article.articleType || '未分类'}`,
      '已带入当前待改写内容，可继续优化或切换其他文章',
      '如需改成其他渠道版本，可切换到内容再利用',
    ],
    content: article.fullText,
    primaryKeywords: article.keywords.slice(0, 3),
    secondaryKeywords: article.keywords.slice(3),
    score: 0,
    scoreLabel: '',
  }
}

function buildRewriteResultFromResponse(response: RewriteArticleResponse): RewriteViewResult {
  return {
    title: response.title,
    summary: response.summary,
    body: buildRewritePreviewBody(response.content),
    keywordTips: response.optimizationNotes,
    channelAdvice: response.channelSuggestions,
    content: response.content,
    primaryKeywords: response.primaryKeywords,
    secondaryKeywords: response.secondaryKeywords,
    score: response.score,
    scoreLabel: response.scoreLabel,
  }
}

function buildTemporarySelectedArticle(
  payload: RewriteFromGeneratedArticlePayload,
  keywords: string[],
): GeneratedArticleListItem {
  return {
    id: `from-generator-${payload.savedAt}`,
    title: payload.title,
    articleType: payload.article_type,
    keywords,
    savedAt: payload.savedAt,
    titleTag: payload.seo_title,
    metaDescription: payload.meta_description,
    summary: payload.meta_description,
    previewBody: buildRewritePreviewBody(payload.content),
    fullText: payload.content,
    sourceArticleId: null,
  }
}

function buildTemporarySelectedDraftArticle(params: {
  id: string
  title: string
  articleType: string | null
  content: string
  keywords: string[]
}): GeneratedArticleListItem {
  return {
    id: `from-draft-${params.id}`,
    title: params.title,
    articleType: params.articleType || '文章草稿',
    keywords: params.keywords,
    savedAt: '',
    titleTag: params.title,
    metaDescription: '',
    summary: '',
    previewBody: buildRewritePreviewBody(params.content),
    fullText: params.content,
    sourceArticleId: null,
  }
}

function getPersistedSourceArticleId(article: GeneratedArticleListItem | null): string | null {
  if (!article) {
    return null
  }

  return article.id.startsWith('from-generator-') ? null : article.id
}

function splitPrimaryAndSecondaryKeywords(value: string, fallbackKeywords: string[] = []) {
  const enteredKeywords = splitKeywords(value)
  const primaryKeywords = enteredKeywords.slice(0, 3)
  const extraSecondaryKeywords = enteredKeywords.slice(3)
  const fallbackSecondaryKeywords = fallbackKeywords.filter((keyword) => !primaryKeywords.includes(keyword))

  return {
    primaryKeywords,
    secondaryKeywords: [...extraSecondaryKeywords, ...fallbackSecondaryKeywords],
  }
}

function resolveRewriteErrorMessage(error: unknown): string {
  const rawMessage = error instanceof Error ? error.message : '未知错误'

  if (/insufficient balance/i.test(rawMessage) || /\b402\b/.test(rawMessage)) {
    return 'AI 服务余额不足，请检查 DeepSeek 账户额度。'
  }

  if (rawMessage.includes('AI 改写服务暂时不可用')) {
    return rawMessage
  }

  return `改写生成失败：${rawMessage}`
}

function RewriteCenter() {
  const [activeTab, setActiveTab] = useState<RewriteTab>('optimize')
  const [optimizeForm, setOptimizeForm] = useState<OptimizeForm>(initialOptimizeForm)
  const [repurposeForm, setRepurposeForm] = useState<RepurposeForm>(initialRepurposeForm)
  const [selectedOptimizeArticle, setSelectedOptimizeArticle] = useState<GeneratedArticleListItem | null>(null)
  const [selectedRepurposeArticle, setSelectedRepurposeArticle] = useState<GeneratedArticleListItem | null>(null)
  const [optimizeSearchQuery, setOptimizeSearchQuery] = useState('')
  const [repurposeSearchQuery, setRepurposeSearchQuery] = useState('')
  const [saveStatus, setSaveStatus] = useState('已保存')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [result, setResult] = useState<RewriteViewResult | null>(null)
  const [articles, setArticles] = useState<GeneratedArticleListItem[]>([])
  const [isLoadingArticles, setIsLoadingArticles] = useState(true)
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null)
  const [rewriteLoadingMode, setRewriteLoadingMode] = useState<RewriteTab | null>(null)
  const [articlePickerTab, setArticlePickerTab] = useState<RewriteTab | null>(null)
  const [isBackConfirmOpen, setIsBackConfirmOpen] = useState(false)
  const [hasRestoredWorkspace, setHasRestoredWorkspace] = useState(false)
  const [isWorkspacePersistenceEnabled, setIsWorkspacePersistenceEnabled] = useState(true)

  const hasRewriteResult = result !== null
  const recentArticles = useMemo(() => articles.slice(0, 3), [articles])
  const filteredOptimizeArticles = useMemo(() => {
    const keyword = optimizeSearchQuery.trim().toLowerCase()

    if (!keyword) {
      return recentArticles
    }

    return articles.filter((item) => item.title.toLowerCase().includes(keyword))
  }, [articles, optimizeSearchQuery, recentArticles])
  const filteredRepurposeArticles = useMemo(() => {
    const keyword = repurposeSearchQuery.trim().toLowerCase()

    if (!keyword) {
      return recentArticles
    }

    return articles.filter((item) => item.title.toLowerCase().includes(keyword))
  }, [articles, repurposeSearchQuery, recentArticles])
  const hasWorkspaceChanges = useMemo(() => {
    return (
      activeTab !== 'optimize' ||
      JSON.stringify(optimizeForm) !== JSON.stringify(initialOptimizeForm) ||
      JSON.stringify(repurposeForm) !== JSON.stringify(initialRepurposeForm) ||
      selectedOptimizeArticle !== null ||
      selectedRepurposeArticle !== null ||
      result !== null
    )
  }, [activeTab, optimizeForm, repurposeForm, result, selectedOptimizeArticle, selectedRepurposeArticle])

  const loadGeneratedArticleOptions = async () => {
    setIsLoadingArticles(true)

    try {
      const rows = await getGeneratedArticles()
      setArticles(rows)
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setToast({ type: 'error', message: `读取正式文章失败：${message}` })
    } finally {
      setIsLoadingArticles(false)
    }
  }

  useEffect(() => {
    void loadGeneratedArticleOptions()
  }, [])

  useEffect(() => {
    const rewriteFromGeneratedArticle = getRewriteFromGeneratedArticle()
    const editingDraft = getEditingDraft()
    const savedWorkspace = getRewriteWorkspace()

    if (rewriteFromGeneratedArticle) {
      const importedKeywords = [
        ...rewriteFromGeneratedArticle.primary_keywords,
        ...rewriteFromGeneratedArticle.secondary_keywords,
        ...rewriteFromGeneratedArticle.semantic_keywords,
        ...rewriteFromGeneratedArticle.long_tail_keywords,
      ].filter(Boolean)
      const importedArticle = buildTemporarySelectedArticle(rewriteFromGeneratedArticle, [...new Set(importedKeywords)])

      setActiveTab('optimize')
      setSelectedOptimizeArticle(importedArticle)
      setSelectedRepurposeArticle(null)
      setOptimizeForm((current) => ({
        ...current,
        articleSearch: rewriteFromGeneratedArticle.title,
        originalContent: rewriteFromGeneratedArticle.content,
        seoKeywords: importedKeywords.join(', '),
      }))
      setOptimizeSearchQuery('')
      setResult(buildRewriteResultFromSourceArticle(importedArticle))
      setSaveStatus('已恢复')
      setHasRestoredWorkspace(true)
      setToast({ type: 'success', message: '已带入 AI文章生成中的当前文章。' })
      return
    }

    if (editingDraft?.route === 'rewrite-center') {
      const detail = editingDraft.draft
      const settingsSnapshot = isRecord(detail.settingsSnapshot) ? detail.settingsSnapshot : {}
      const recovery = (isRecord(editingDraft.recovery) ? editingDraft.recovery : {}) as EditingDraftRecovery
      const restoredKeywords = [
        ...getStringArray(recovery.primary_keywords),
        ...getStringArray(recovery.secondary_keywords),
        ...getStringArray(recovery.semantic_keywords),
        ...getStringArray(recovery.long_tail_keywords),
      ]
      const restoredContent =
        typeof recovery.content === 'string' && recovery.content.trim() ? recovery.content : detail.fullText || ''
      const importedDraftArticle = buildTemporarySelectedDraftArticle({
        id: detail.id,
        title: typeof recovery.title === 'string' && recovery.title.trim() ? recovery.title : detail.title,
        articleType:
          typeof recovery.article_type === 'string' && recovery.article_type.trim() ? recovery.article_type : detail.articleType,
        content: restoredContent,
        keywords: [...new Set(restoredKeywords)],
      })

      setActiveTab('optimize')
      setSelectedOptimizeArticle(importedDraftArticle)
      setSelectedRepurposeArticle(null)
      setOptimizeSearchQuery('')
      setRepurposeSearchQuery('')
      setResult(restoreRewriteResult(detail))
      setSaveStatus('已恢复')
      setHasRestoredWorkspace(true)
      setToast({ type: 'success', message: '已恢复任务中心中的改写草稿，可继续编辑。' })

      setOptimizeForm((current) => ({
        ...current,
        articleSearch: importedDraftArticle.title || current.articleSearch,
        originalContent: restoredContent || current.originalContent,
        requestDescription:
          isRecord(settingsSnapshot.optimizeForm) && typeof settingsSnapshot.optimizeForm.requestDescription === 'string'
            ? settingsSnapshot.optimizeForm.requestDescription
            : isRecord(settingsSnapshot.repurposeForm) && typeof settingsSnapshot.repurposeForm.requestDescription === 'string'
              ? settingsSnapshot.repurposeForm.requestDescription
              : current.requestDescription,
        seoKeywords: restoredKeywords.join(', '),
      }))
      return
    }

    if (savedWorkspace) {
      setActiveTab(savedWorkspace.activeTab === 'repurpose' ? 'repurpose' : 'optimize')
      setOptimizeForm(mergeOptimizeForm(savedWorkspace.optimizeForm))
      setRepurposeForm(mergeRepurposeForm(savedWorkspace.repurposeForm))
      setSelectedOptimizeArticle(savedWorkspace.selectedOptimizeArticle ?? null)
      setSelectedRepurposeArticle(savedWorkspace.selectedRepurposeArticle ?? null)
      setOptimizeSearchQuery('')
      setRepurposeSearchQuery('')
      setResult(normalizeRewriteViewResult(savedWorkspace.result) ?? null)
      setSaveStatus('已恢复')
      setHasRestoredWorkspace(true)
      setToast({ type: 'success', message: '已恢复上次保留的改写内容。' })
    }
  }, [])

  useEffect(() => {
    if (!isWorkspacePersistenceEnabled) {
      return
    }

    if (!hasRestoredWorkspace && !hasWorkspaceChanges) {
      return
    }

    saveRewriteWorkspace({
      activeTab,
      optimizeForm,
      repurposeForm,
      selectedOptimizeArticle,
      selectedRepurposeArticle,
      result,
    })
  }, [
    activeTab,
    hasRestoredWorkspace,
    hasWorkspaceChanges,
    isWorkspacePersistenceEnabled,
    optimizeForm,
    repurposeForm,
    result,
    selectedOptimizeArticle,
    selectedRepurposeArticle,
  ])

  const updateOptimizeField = <K extends keyof OptimizeForm>(key: K, value: OptimizeForm[K]) => {
    setSaveStatus('编辑中')
    setToast(null)
    setOptimizeForm((current) => ({ ...current, [key]: value }))
  }

  const updateRepurposeField = <K extends keyof RepurposeForm>(key: K, value: RepurposeForm[K]) => {
    setSaveStatus('编辑中')
    setToast(null)
    setRepurposeForm((current) => ({ ...current, [key]: value }))
  }

  const handleOptimizeRequestChange = (value: string) => {
    updateOptimizeField('requestDescription', value.slice(0, 200))
  }

  const handleRepurposeRequestChange = (value: string) => {
    updateRepurposeField('requestDescription', value.slice(0, 200))
  }

  const applyArticleToTab = (tab: RewriteTab, article: GeneratedArticleListItem) => {
    setSaveStatus('编辑中')
    setToast(null)

    if (tab === 'optimize') {
      setSelectedOptimizeArticle(article)
      setOptimizeForm((current) => ({
        ...current,
        articleSearch: article.title,
        originalContent: article.fullText,
        seoKeywords: current.seoKeywords.trim() ? current.seoKeywords : (article.keywords ?? []).join(', '),
      }))
      return
    }

    setSelectedRepurposeArticle(article)
    setRepurposeForm((current) => ({
      ...current,
      articleSearch: article.title,
      originalContent: article.fullText,
      keepKeywords: current.keepKeywords.trim() ? current.keepKeywords : (article.keywords ?? []).join(', '),
    }))
  }

  const clearSelectedArticle = (tab: RewriteTab) => {
    setSaveStatus('编辑中')
    setToast(null)

    if (tab === 'optimize') {
      const shouldClearOriginalContent =
        Boolean(selectedOptimizeArticle) && optimizeForm.originalContent.trim() === (selectedOptimizeArticle?.fullText || '').trim()
      setSelectedOptimizeArticle(null)
      setOptimizeForm((current) => ({
        ...current,
        articleSearch: '',
        originalContent: shouldClearOriginalContent ? '' : current.originalContent,
      }))
      return
    }

    const shouldClearOriginalContent =
      Boolean(selectedRepurposeArticle) && repurposeForm.originalContent.trim() === (selectedRepurposeArticle?.fullText || '').trim()
    setSelectedRepurposeArticle(null)
    setRepurposeForm((current) => ({
      ...current,
      articleSearch: '',
      originalContent: shouldClearOriginalContent ? '' : current.originalContent,
    }))
  }

  const toggleGoal = (goal: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setOptimizeForm((current) => ({
      ...current,
      goals: current.goals.includes(goal) ? current.goals.filter((item) => item !== goal) : [...current.goals, goal],
    }))
  }

  const handleOptimize = async () => {
    const sourceTitle = selectedOptimizeArticle?.title || optimizeForm.articleSearch || '当前文章'
    const articleType = selectedOptimizeArticle?.articleType || '内容优化'
    const originalContent = optimizeForm.originalContent.trim()
    const { primaryKeywords, secondaryKeywords } = splitPrimaryAndSecondaryKeywords(
      optimizeForm.seoKeywords,
      selectedOptimizeArticle?.keywords ?? [],
    )

    if (!originalContent) {
      setToast({ type: 'error', message: '请先选择文章或输入需要优化的原文内容。' })
      return
    }

    setRewriteLoadingMode('optimize')
    setToast(null)

    try {
      const response = await rewriteArticle({
        mode: 'optimize',
        sourceTitle,
        sourceContent: originalContent,
        articleType,
        rewriteRequirement: optimizeForm.requestDescription,
        optimizationGoals: optimizeForm.goals,
        rewriteStrength: optimizeForm.strength,
        tone: optimizeForm.style,
        primaryKeywords,
        secondaryKeywords,
        useMock: false,
      })

      setResult(buildRewriteResultFromResponse(response))
      setSaveStatus('已保存')
      setToast({ type: 'success', message: '优化结果已生成。' })
    } catch (error) {
      setToast({ type: 'error', message: resolveRewriteErrorMessage(error) })
    } finally {
      setRewriteLoadingMode(null)
    }
  }

  const handleRepurpose = async () => {
    const sourceTitle = selectedRepurposeArticle?.title || repurposeForm.articleSearch || '当前文章'
    const articleType = selectedRepurposeArticle?.articleType || '内容再利用'
    const originalContent = repurposeForm.originalContent.trim()
    const { primaryKeywords, secondaryKeywords } = splitPrimaryAndSecondaryKeywords(
      repurposeForm.keepKeywords,
      selectedRepurposeArticle?.keywords ?? [],
    )

    if (!originalContent) {
      setToast({ type: 'error', message: '请先选择文章或输入需要再利用的原文内容。' })
      return
    }

    setRewriteLoadingMode('repurpose')
    setToast(null)

    try {
      const response = await rewriteArticle({
        mode: 'repurpose',
        sourceTitle,
        sourceContent: originalContent,
        articleType,
        rewriteRequirement: repurposeForm.requestDescription,
        targetChannel: repurposeForm.channel,
        outputFormat: repurposeForm.output,
        outputLength: '未指定',
        tone: repurposeForm.tone,
        primaryKeywords,
        secondaryKeywords,
        useMock: false,
      })

      setResult(buildRewriteResultFromResponse(response))
      setSaveStatus('已保存')
      setToast({ type: 'success', message: '再利用内容已生成。' })
    } catch (error) {
      setToast({ type: 'error', message: resolveRewriteErrorMessage(error) })
    } finally {
      setRewriteLoadingMode(null)
    }
  }

  const handleSaveDraft = async () => {
    if (!result) {
      setToast({ type: 'error', message: '请先生成改写结果，再保存草稿。' })
      return
    }

    const sourceArticle = activeTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle
    const sourceArticleId = getPersistedSourceArticleId(sourceArticle)
    const articleType =
      activeTab === 'optimize' ? sourceArticle?.articleType ?? '内容优化' : repurposeForm.channel || repurposeForm.output || '内容再利用'
    const primaryKeywords = result.primaryKeywords
    const secondaryKeywords = result.secondaryKeywords

    setActionLoadingKey('draft')

    try {
      await createArticleDraft({
        title: result.title,
        articleType,
        draftType: 'rewrite_draft',
        sourceGeneratedArticleId: sourceArticleId,
        titleTag: result.title,
        metaDescription: result.summary,
        summary: result.summary,
        previewBody: result.body,
        fullText: buildRewriteFullText(result),
        seoSummary: result.summary,
        settingsSnapshot: {
          mode: activeTab,
          optimizeForm,
          repurposeForm,
          sourceArticleId,
          sourceArticleTitle: sourceArticle?.title ?? null,
        },
        contentSnapshot: {
          mode: activeTab,
          sourceArticleId,
          sourceArticleTitle: sourceArticle?.title ?? null,
          sourceArticleType: sourceArticle?.articleType ?? null,
          sourceTitleTag: sourceArticle?.titleTag ?? null,
          sourceKeywords: sourceArticle?.keywords ?? [],
          rewriteResult: result,
          primaryKeywords,
          secondaryKeywords,
          score: result.score,
          scoreLabel: result.scoreLabel,
        },
      })

      setSaveStatus('已保存')
      setToast({ type: 'success', message: '已保存为改写草稿，可在任务中心继续编辑。' })
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setToast({ type: 'error', message: `保存草稿失败：${message}` })
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleFormalSave = async () => {
    if (!result) {
      setToast({ type: 'error', message: '请先生成改写结果，再正式保存。' })
      return
    }

    const sourceArticle = activeTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle
    const sourceArticleId = getPersistedSourceArticleId(sourceArticle)
    const articleType =
      activeTab === 'optimize' ? sourceArticle?.articleType ?? '内容优化' : repurposeForm.channel || repurposeForm.output || '内容再利用'
    const keywords = [...result.primaryKeywords, ...result.secondaryKeywords]

    setActionLoadingKey('article')

    try {
      await createGeneratedArticle({
        title: result.title,
        articleType,
        sourceModule: 'rewrite-center',
        keywords,
        titleTag: result.title,
        metaDescription: result.summary,
        summary: result.summary,
        previewBody: result.body,
        bodySections: [
          {
            heading: activeTab === 'optimize' ? '优化结果' : '再利用内容',
            paragraphs: result.body,
          },
        ],
        fullText: buildRewriteFullText(result),
        seoSummary: result.summary,
        sourceArticleId,
        contentSnapshot: {
          mode: activeTab,
          sourceArticleId,
          sourceArticleTitle: sourceArticle?.title ?? null,
          sourceArticleType: sourceArticle?.articleType ?? null,
          sourceKeywords: sourceArticle?.keywords ?? [],
          optimizeForm,
          repurposeForm,
          rewriteResult: result,
          primaryKeywords: result.primaryKeywords,
          secondaryKeywords: result.secondaryKeywords,
          score: result.score,
          scoreLabel: result.scoreLabel,
        },
      })

      setSaveStatus('已保存')
      setToast({ type: 'success', message: '改写结果已正式保存，可在内容生成记录中查看。' })
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      setToast({ type: 'error', message: `正式保存失败：${message}` })
    } finally {
      setActionLoadingKey(null)
    }
  }

  const handleCopyResult = async () => {
    if (!result) {
      setToast({ type: 'error', message: '请先生成改写结果，再复制内容。' })
      return
    }

    const copyText = result.content || result.body.join('\n\n')

    try {
      await navigator.clipboard.writeText(copyText)
    } catch {
      // Ignore clipboard permission failures in the mock demo.
    }

    setToast({ type: 'success', message: '已复制改写内容。' })
  }

  const toggleChannel = (channel: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setRepurposeForm((current) => ({
      ...current,
      channel: current.channel === channel ? '' : channel,
    }))
  }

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
    saveRewriteWorkspace({
      activeTab,
      optimizeForm,
      repurposeForm,
      selectedOptimizeArticle,
      selectedRepurposeArticle,
      result,
    })
    setIsBackConfirmOpen(false)
    navigateAwayFromWorkspace()
  }

  const handleDiscardWorkspaceAndLeave = () => {
    setIsWorkspacePersistenceEnabled(false)
    clearRewriteCenterRecoveryState()
    setActiveTab('optimize')
    setOptimizeForm(initialOptimizeForm)
    setRepurposeForm(initialRepurposeForm)
    setSelectedOptimizeArticle(null)
    setSelectedRepurposeArticle(null)
    setOptimizeSearchQuery('')
    setRepurposeSearchQuery('')
    setArticlePickerTab(null)
    setResult(null)
    setRewriteLoadingMode(null)
    setToast(null)
    setSaveStatus('已保存')
    setHasRestoredWorkspace(false)
    setIsBackConfirmOpen(false)
    navigateAwayFromWorkspace()
  }

  const renderArticlePicker = (tab: RewriteTab) => {
    const selectedArticle = tab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle
    const searchQuery = tab === 'optimize' ? optimizeSearchQuery : repurposeSearchQuery
    const visibleArticles = tab === 'optimize' ? filteredOptimizeArticles : filteredRepurposeArticles
    const hasSearchQuery = searchQuery.trim().length > 0

    return (
      <div className="field field--full">
        <span>搜索或选择文章</span>
        <label className="field">
          <input
            value={searchQuery}
            placeholder="请输入文章标题关键词，搜索已正式保存的文章"
            onChange={(event) => {
              const nextValue = event.target.value

              if (tab === 'optimize') {
                setOptimizeSearchQuery(nextValue)
                return
              }

              setRepurposeSearchQuery(nextValue)
            }}
          />
        </label>
        {selectedArticle ? (
          <div className="selected-article-card" style={{ alignItems: 'center', minHeight: 52, paddingBlock: 10 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong
                title={selectedArticle.title}
                style={{
                  display: '-webkit-box',
                  overflow: 'hidden',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  lineHeight: 1.45,
                }}
              >
                {selectedArticle.title}
              </strong>
            </div>
            <button
              type="button"
              className="button button--text selected-article-card__remove"
              onClick={() => clearSelectedArticle(tab)}
            >
              取消选择
            </button>
          </div>
        ) : null}
        {selectedArticle ? null : isLoadingArticles ? (
          <div className="task-center-empty">
            <strong>正在加载正式文章</strong>
            <p>正在从 Supabase 读取 `generated_articles`，请稍候。</p>
          </div>
        ) : articles.length > 0 ? (
          <>
            <div className="rewrite-search-results" style={{ gap: 8, marginTop: selectedArticle ? 8 : 10 }}>
              {visibleArticles.length > 0 ? (
                visibleArticles.map((article) => (
                  <button
                    key={`${tab}-${article.id}`}
                    type="button"
                    className="rewrite-search-item"
                    onClick={() => applyArticleToTab(tab, article)}
                    style={{
                      minHeight: 44,
                      padding: '10px 12px',
                      justifyContent: 'flex-start',
                    }}
                  >
                    <span
                      title={article.title}
                      style={{
                        display: '-webkit-box',
                        overflow: 'hidden',
                        textAlign: 'left',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        lineHeight: 1.45,
                        width: '100%',
                      }}
                    >
                      {article.title}
                    </span>
                  </button>
                ))
              ) : (
                <div className="task-center-empty">
                  <strong>未找到匹配的正式文章</strong>
                  <p>请尝试更换标题关键词，或点击下方按钮查看全部正式文章。</p>
                </div>
              )}
            </div>
            <div className="workspace-action-bar workspace-action-bar--inline" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="button button--secondary button--small"
                onClick={() => setArticlePickerTab(tab)}
              >
                查看全部文章
              </button>
            </div>
            {!hasSearchQuery && visibleArticles.length > 0 ? null : null}
          </>
        ) : (
          <div className="task-center-empty">
            <strong>暂无正式保存文章</strong>
            <p>请先在 AI文章生成中正式保存文章，或手动粘贴原文。</p>
          </div>
        )}
      </div>
    )
  }

  const leftPanel = (
    <div className="workspace-stack">
      <div className="tab-switcher">
        <button
          type="button"
          className={`tab-switcher__item ${activeTab === 'optimize' ? 'tab-switcher__item--active' : ''}`}
          onClick={() => setActiveTab('optimize')}
        >
          内容优化
        </button>
        <button
          type="button"
          className={`tab-switcher__item ${activeTab === 'repurpose' ? 'tab-switcher__item--active' : ''}`}
          onClick={() => setActiveTab('repurpose')}
        >
          内容再利用
        </button>
      </div>

      {activeTab === 'optimize' ? (
        <SectionCard title="内容优化" description="对已有文章进行质量提升和 SEO 优化。">
          <div className="form-grid">
            {renderArticlePicker('optimize')}
            <label className="field field--full">
              <span>手动输入或粘贴文章内容</span>
              <textarea
                rows={6}
                placeholder="请粘贴需要优化或再利用的原文内容"
                value={optimizeForm.originalContent}
                onChange={(event) => updateOptimizeField('originalContent', event.target.value)}
              />
            </label>
            <label className="field field--full">
              <span>改写需求描述</span>
              <span className="field__hint">补充本次改写的具体要求，例如希望突出什么、弱化什么、面向谁、改成什么语气。</span>
              <textarea
                rows={4}
                maxLength={200}
                placeholder="请描述本次希望如何改写，最多 200 字"
                value={optimizeForm.requestDescription}
                onChange={(event) => handleOptimizeRequestChange(event.target.value)}
              />
              <span className="field__counter">{optimizeForm.requestDescription.length}/200</span>
            </label>
            <div className="field field--full">
              <span>优化目标</span>
              <div className="chip-group">
                {optimizeGoalOptions.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    className={`chip ${optimizeForm.goals.includes(goal) ? 'chip--active' : ''}`}
                    onClick={() => toggleGoal(goal)}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span>改写强度</span>
              <select value={optimizeForm.strength} onChange={(event) => updateOptimizeField('strength', event.target.value)}>
                {rewriteStrengthOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>文章风格</span>
              <select value={optimizeForm.style} onChange={(event) => updateOptimizeField('style', event.target.value)}>
                {articleStyleOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--full">
              <span>SEO 优化关键词</span>
              <textarea
                rows={3}
                placeholder="请输入希望保留或强化的 SEO 关键词，可用逗号分隔"
                value={optimizeForm.seoKeywords}
                onChange={(event) => updateOptimizeField('seoKeywords', event.target.value)}
              />
            </label>
            <label className="field field--full">
              <span>字数调整</span>
              <select value={optimizeForm.wordAdjust} onChange={(event) => updateOptimizeField('wordAdjust', event.target.value)}>
                {wordAdjustOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="workspace-action-bar workspace-action-bar--inline">
            <button
              type="button"
              className="button button--primary"
              onClick={() => void handleOptimize()}
              disabled={rewriteLoadingMode !== null}
            >
              {rewriteLoadingMode === 'optimize' ? '生成中...' : '开始优化'}
            </button>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="内容再利用" description="把已有 SEO 文章改写成适合其他渠道的内容版本。">
          <div className="form-grid">
            {renderArticlePicker('repurpose')}
            <label className="field field--full">
              <span>手动输入或粘贴原始内容</span>
              <textarea
                rows={6}
                placeholder="请粘贴需要优化或再利用的原文内容"
                value={repurposeForm.originalContent}
                onChange={(event) => updateRepurposeField('originalContent', event.target.value)}
              />
            </label>
            <label className="field field--full">
              <span>再利用需求描述</span>
              <span className="field__hint">补充希望改写成什么渠道风格、重点保留什么信息、希望读者采取什么行动。</span>
              <textarea
                rows={4}
                maxLength={200}
                placeholder="请描述本次希望如何改写，最多 200 字"
                value={repurposeForm.requestDescription}
                onChange={(event) => handleRepurposeRequestChange(event.target.value)}
              />
              <span className="field__counter">{repurposeForm.requestDescription.length}/200</span>
            </label>
            <label className="field">
              <span>目标渠道</span>
              <span className="field__hint">请选择希望复用到的渠道</span>
              <div className="chip-group">
                {repurposeChannelOptions.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`chip ${repurposeForm.channel === item.value ? 'chip--active' : ''}`}
                    onClick={() => toggleChannel(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </label>
            <label className="field">
              <span>输出形式</span>
              <select value={repurposeForm.output} onChange={(event) => updateRepurposeField('output', event.target.value)}>
                <option value="" disabled>
                  请选择输出内容形式
                </option>
                {repurposeOutputOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--full">
              <span>目标受众</span>
              <textarea
                rows={3}
                placeholder="请输入文章面向的人群或业务对象"
                value={repurposeForm.audience}
                onChange={(event) => updateRepurposeField('audience', event.target.value)}
              />
            </label>
            <label className="field">
              <span>语气风格</span>
              <select value={repurposeForm.tone} onChange={(event) => updateRepurposeField('tone', event.target.value)}>
                {repurposeToneOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>保留关键词</span>
              <textarea
                rows={3}
                placeholder="请输入希望保留或强化的关键词"
                value={repurposeForm.keepKeywords}
                onChange={(event) => updateRepurposeField('keepKeywords', event.target.value)}
              />
            </label>
          </div>
          <div className="workspace-action-bar workspace-action-bar--inline">
            <button
              type="button"
              className="button button--primary"
              onClick={() => void handleRepurpose()}
              disabled={rewriteLoadingMode !== null}
            >
              {rewriteLoadingMode === 'repurpose' ? '生成中...' : '生成再利用内容'}
            </button>
          </div>
        </SectionCard>
      )}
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
        title="改写结果预览"
        description={
          rewriteLoadingMode
            ? '正在调用本地 AI 改写服务生成结果，请稍候。'
            : hasRewriteResult
              ? '展示改写后的标题、优化说明、正文和渠道适配建议。'
              : '待生成改写结果'
        }
        aside={
          <div className="inline-actions">
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={() => void handleSaveDraft()}
              disabled={actionLoadingKey === 'draft' || rewriteLoadingMode !== null}
            >
              {actionLoadingKey === 'draft' ? '保存中...' : '保存草稿'}
            </button>
            <button
              type="button"
              className="button button--primary button--small"
              onClick={() => void handleFormalSave()}
              disabled={actionLoadingKey === 'article' || rewriteLoadingMode !== null}
            >
              {actionLoadingKey === 'article' ? '保存中...' : '正式保存'}
            </button>
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={handleCopyResult}
              disabled={rewriteLoadingMode !== null}
            >
              复制内容
            </button>
          </div>
        }
      >
        {rewriteLoadingMode && !result ? (
          <div className="task-center-empty">
            <strong>正在生成改写结果</strong>
            <p>{rewriteLoadingMode === 'optimize' ? '正在进行内容优化，请稍候。' : '正在生成再利用内容，请稍候。'}</p>
          </div>
        ) : result ? (
          <>
            <article className="article-preview">
              <h1>{result.title}</h1>
              <p className="article-preview__lead">{result.summary}</p>
              {result.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </article>
            {result.score > 0 || result.scoreLabel ? (
              <div className="result-card result-card--blue">
                <strong>改写评分</strong>
                <p>{result.score > 0 ? `${result.score} 分` : '待评估'}</p>
                <p>{result.scoreLabel || '已生成结果，可继续人工复查。'}</p>
              </div>
            ) : null}
            <div className="result-grid">
              <div className="result-card result-card--green">
                <strong>关键词覆盖提示</strong>
                {result.primaryKeywords.length > 0 ? <p>主关键词：{result.primaryKeywords.join('、')}</p> : null}
                {result.secondaryKeywords.length > 0 ? <p>次关键词：{result.secondaryKeywords.join('、')}</p> : null}
                <ul>
                  {result.keywordTips.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="result-card result-card--pink">
                <strong>渠道适配建议</strong>
                <ul>
                  {result.channelAdvice.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        ) : (
          <div className="task-center-empty">
            <strong>待生成改写结果</strong>
            <p>请选择一篇正式文章，或手动粘贴原文内容，再点击「开始优化」或「生成再利用内容」。</p>
          </div>
        )}
      </SectionCard>
    </div>
  )

  return (
    <>
      <WorkspaceLayout
        title="智能改写中心"
        subtitle="工作台模式：左侧配置优化目标与再利用参数，右侧展示当前待改写内容与改写结果。"
        statusLabel={saveStatus}
        onBackClick={handleBackClick}
        pageHeader={{
          className: 'workspace-title-banner--rewrite-center',
          eyebrow: 'REWRITE CENTER',
          title: '智能改写中心',
          description: '对正式保存的 SEO 文章进行质量优化或多渠道再利用，也支持手动粘贴内容进行改写。',
        }}
        left={leftPanel}
        right={rightPanel}
      />

      {isBackConfirmOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsBackConfirmOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rewrite-center-back-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="rewrite-center-back-title">是否保留当前改写内容？</h2>
                <p>保留后，下次回到智能改写中心会恢复当前输入和生成结果；不保留则清空本次未保存内容。</p>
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

      {articlePickerTab ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setArticlePickerTab(null)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rewrite-article-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="rewrite-article-picker-title">全部正式文章</h2>
                <p>选择一篇正式保存文章带入当前改写 tab，带入后可继续调整原文和参数。</p>
              </div>
            </div>

            {articles.length > 0 ? (
              <div className="task-center-table">
                <div className="task-center-table__head">
                  <span>文章标题</span>
                  <span>文章类型</span>
                  <span>保存时间</span>
                  <span>操作</span>
                </div>
                {articles.map((article) => (
                  <div
                    key={article.id}
                    className={`task-center-table__row rewrite-article-picker__row ${
                      (articlePickerTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle)?.id === article.id
                        ? 'rewrite-article-picker__row--selected'
                        : ''
                    }`}
                  >
                    <strong
                      title={article.title}
                      style={{
                        display: '-webkit-box',
                        overflow: 'hidden',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        lineHeight: 1.45,
                      }}
                    >
                      {article.title}
                    </strong>
                    <span>{article.articleType || '—'}</span>
                    <span>{article.savedAt}</span>
                    <div className="task-center-table__actions">
                      <button
                        type="button"
                        className={`button button--table ${
                          (articlePickerTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle)?.id === article.id
                            ? 'button--table-selected'
                            : ''
                        }`}
                        onClick={() => {
                          applyArticleToTab(articlePickerTab, article)
                          setArticlePickerTab(null)
                        }}
                      >
                        {(articlePickerTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle)?.id === article.id
                          ? '已选中'
                          : '选择'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="task-center-empty">
                <strong>暂无正式保存文章</strong>
                <p>请先在 AI文章生成中正式保存文章，或手动粘贴原文。</p>
              </div>
            )}

            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setArticlePickerTab(null)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default RewriteCenter
