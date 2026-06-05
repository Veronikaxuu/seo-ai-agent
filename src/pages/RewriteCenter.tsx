import { useEffect, useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import WorkspaceLayout from '../components/WorkspaceLayout'
import {
  articleStyleOptions,
  optimizeGoalOptions,
  optimizedRewriteResult,
  repurposeChannelOptions,
  repurposedRewriteResult,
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
import { getEditingDraft, getRewriteFromGeneratedArticle, type RewriteFromGeneratedArticlePayload } from '../lib/articleWorkspace'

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

const initialOptimizeForm: OptimizeForm = {
  articleSearch: '',
  originalContent:
    '当前文章已经具备基本结构，但标题转化感不足，长尾关键词覆盖偏少，且正文部分还可以进一步增强问题导向。',
  requestDescription: '',
  goals: ['提升专业度', '增强 SEO 关键词覆盖', '优化标题和摘要'],
  strength: '中度',
  style: '专业可信',
  seoKeywords: '玻尿酸保湿精华液, 敏感肌补水精华, 保湿精华液推荐',
  wordAdjust: '保持',
}

const initialRepurposeForm: RepurposeForm = {
  articleSearch: '',
  originalContent: '',
  requestDescription: '',
  channel: '公众号',
  output: '长文',
  audience: '关注护肤、希望快速理解产品价值的泛用户',
  tone: '专业',
  keepKeywords: '玻尿酸保湿精华液, 敏感肌, 补水修护',
}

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

function buildRewriteFullText(result: RewriteResult): string {
  return [result.title, result.summary, ...result.body].join('\n\n')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function restoreRewriteResult(detail: ArticleDraftDetail): RewriteResult {
  const contentSnapshot = isRecord(detail.contentSnapshot) ? detail.contentSnapshot : {}
  const savedResult = contentSnapshot.rewriteResult

  if (isRecord(savedResult)) {
    return savedResult as RewriteResult
  }

  return {
    title: detail.title,
    summary: detail.summary || detail.seoSummary || detail.metaDescription,
    body: detail.previewBody.length > 0 ? detail.previewBody : [detail.fullText].filter(Boolean),
    keywordTips: splitKeywords(detail.metaDescription).slice(0, 3),
    channelAdvice: splitKeywords(detail.metaDescription).slice(0, 3),
  }
}

type RewriteSourceArticle = Pick<
  GeneratedArticleListItem,
  'title' | 'articleType' | 'keywords' | 'savedAt' | 'titleTag' | 'metaDescription' | 'summary' | 'previewBody' | 'fullText'
>

function buildRewritePreviewBody(content: string): string[] {
  return content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
}

function buildRewriteResultFromSourceArticle(article: RewriteSourceArticle): RewriteResult {
  const previewBody = article.previewBody.length > 0 ? article.previewBody : buildRewritePreviewBody(article.fullText)
  const normalizedBody = previewBody.filter((paragraph) => paragraph !== article.title)
  const keywordTips = article.keywords.length > 0 ? article.keywords.slice(0, 4) : splitKeywords(article.metaDescription).slice(0, 4)

  return {
    title: article.title,
    summary: article.summary || article.metaDescription || normalizedBody[0] || '',
    body: normalizedBody.length > 0 ? normalizedBody : [article.fullText].filter(Boolean),
    keywordTips,
    channelAdvice: [
      `当前文章类型：${article.articleType || '未分类'}`,
      '已带入 AI文章生成中的当前文章',
      '如需切换其他历史文章，可在左侧重新搜索并选择',
    ],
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

function RewriteCenter() {
  const [activeTab, setActiveTab] = useState<RewriteTab>('optimize')
  const [optimizeForm, setOptimizeForm] = useState<OptimizeForm>(initialOptimizeForm)
  const [repurposeForm, setRepurposeForm] = useState<RepurposeForm>(initialRepurposeForm)
  const [selectedOptimizeArticle, setSelectedOptimizeArticle] = useState<GeneratedArticleListItem | null>(null)
  const [selectedRepurposeArticle, setSelectedRepurposeArticle] = useState<GeneratedArticleListItem | null>(null)
  const [isOptimizeSearchActive, setIsOptimizeSearchActive] = useState(false)
  const [isRepurposeSearchActive, setIsRepurposeSearchActive] = useState(false)
  const [saveStatus, setSaveStatus] = useState('已保存')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [result, setResult] = useState<RewriteResult>(optimizedRewriteResult)
  const [articles, setArticles] = useState<GeneratedArticleListItem[]>([])
  const [isLoadingArticles, setIsLoadingArticles] = useState(true)
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null)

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
      setResult(buildRewriteResultFromSourceArticle(importedArticle))
      setSaveStatus('已恢复')
      setToast({ type: 'success', message: '已带入 AI文章生成中的当前文章。' })
      return
    }

    if (editingDraft?.route !== 'rewrite-center') {
      return
    }

    const detail = editingDraft.draft
    const settingsSnapshot = isRecord(detail.settingsSnapshot) ? detail.settingsSnapshot : {}
    const mode = settingsSnapshot.mode === 'repurpose' ? 'repurpose' : 'optimize'

    setActiveTab(mode)
    setResult(restoreRewriteResult(detail))
    setSaveStatus('已恢复')
    setToast({ type: 'success', message: '已恢复任务中心中的改写草稿，可继续编辑。' })

    if (mode === 'optimize') {
      setOptimizeForm((current) => ({
        ...current,
        articleSearch: typeof settingsSnapshot.sourceArticleTitle === 'string' ? settingsSnapshot.sourceArticleTitle : current.articleSearch,
        originalContent: detail.fullText || current.originalContent,
        requestDescription:
          isRecord(settingsSnapshot.optimizeForm) && typeof settingsSnapshot.optimizeForm.requestDescription === 'string'
            ? settingsSnapshot.optimizeForm.requestDescription
            : current.requestDescription,
        seoKeywords:
          isRecord(detail.contentSnapshot) && Array.isArray(detail.contentSnapshot.primaryKeywords)
            ? detail.contentSnapshot.primaryKeywords.join(', ')
            : current.seoKeywords,
      }))
    } else {
      setRepurposeForm((current) => ({
        ...current,
        articleSearch: typeof settingsSnapshot.sourceArticleTitle === 'string' ? settingsSnapshot.sourceArticleTitle : current.articleSearch,
        originalContent: detail.fullText || current.originalContent,
        requestDescription:
          isRecord(settingsSnapshot.repurposeForm) && typeof settingsSnapshot.repurposeForm.requestDescription === 'string'
            ? settingsSnapshot.repurposeForm.requestDescription
            : current.requestDescription,
        keepKeywords:
          isRecord(detail.contentSnapshot) && Array.isArray(detail.contentSnapshot.primaryKeywords)
            ? detail.contentSnapshot.primaryKeywords.join(', ')
            : current.keepKeywords,
      }))
    }
  }, [])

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

  const toggleGoal = (goal: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setOptimizeForm((current) => ({
      ...current,
      goals: current.goals.includes(goal)
        ? current.goals.filter((item) => item !== goal)
        : [...current.goals, goal],
    }))
  }

  const handleOptimize = () => {
    setResult(optimizedRewriteResult)
    setSaveStatus('已保存')
    setToast({ type: 'success', message: '优化结果已生成' })
  }

  const handleRepurpose = () => {
    setResult(repurposedRewriteResult)
    setSaveStatus('已保存')
    setToast({ type: 'success', message: '再利用内容已生成' })
  }

  const handleSaveDraft = async () => {
    const sourceArticle = activeTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle
    const articleType =
      activeTab === 'optimize' ? sourceArticle?.articleType ?? '内容优化' : repurposeForm.channel || repurposeForm.output || '内容再利用'
    const seoKeywords = activeTab === 'optimize' ? splitKeywords(optimizeForm.seoKeywords) : splitKeywords(repurposeForm.keepKeywords)

    setActionLoadingKey('draft')

    try {
      await createArticleDraft({
        title: result.title,
        articleType,
        draftType: 'rewrite_draft',
        sourceGeneratedArticleId: sourceArticle?.id ?? null,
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
          sourceArticleId: sourceArticle?.id ?? null,
          sourceArticleTitle: sourceArticle?.title ?? null,
        },
        contentSnapshot: {
          mode: activeTab,
          sourceArticleId: sourceArticle?.id ?? null,
          sourceArticleTitle: sourceArticle?.title ?? null,
          sourceArticleType: sourceArticle?.articleType ?? null,
          sourceTitleTag: sourceArticle?.titleTag ?? null,
          sourceKeywords: sourceArticle?.keywords ?? [],
          rewriteResult: result,
          primaryKeywords: seoKeywords,
          secondaryKeywords: activeTab === 'optimize' ? result.keywordTips : result.channelAdvice,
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
    const sourceArticle = activeTab === 'optimize' ? selectedOptimizeArticle : selectedRepurposeArticle
    const articleType =
      activeTab === 'optimize' ? sourceArticle?.articleType ?? '内容优化' : repurposeForm.channel || repurposeForm.output || '内容再利用'
    const keywords = activeTab === 'optimize' ? splitKeywords(optimizeForm.seoKeywords) : splitKeywords(repurposeForm.keepKeywords)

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
        sourceArticleId: sourceArticle?.id ?? null,
        contentSnapshot: {
          mode: activeTab,
          sourceArticleId: sourceArticle?.id ?? null,
          sourceArticleTitle: sourceArticle?.title ?? null,
          sourceArticleType: sourceArticle?.articleType ?? null,
          sourceKeywords: sourceArticle?.keywords ?? [],
          optimizeForm,
          repurposeForm,
          rewriteResult: result,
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
    const copyText = result.body.join('\n\n')

    try {
      await navigator.clipboard.writeText(copyText)
    } catch {
      // Ignore clipboard permission failures in the mock demo.
    }

    setToast({ type: 'success', message: '已复制改写内容。' })
  }

  const filteredOptimizeArticles = useMemo(() => {
    const keyword = optimizeForm.articleSearch.trim()
    if (!keyword) {
      return articles
    }
    return articles.filter((item) => item.title.includes(keyword) || item.keywords.some((tag) => tag.includes(keyword)))
  }, [articles, optimizeForm.articleSearch])

  const filteredRepurposeArticles = useMemo(() => {
    const keyword = repurposeForm.articleSearch.trim()
    if (!keyword) {
      return articles
    }
    return articles.filter((item) => item.title.includes(keyword) || item.keywords.some((tag) => tag.includes(keyword)))
  }, [articles, repurposeForm.articleSearch])

  const toggleChannel = (channel: string) => {
    setSaveStatus('编辑中')
    setToast(null)
    setRepurposeForm((current) => ({
      ...current,
      channel: current.channel === channel ? '' : channel,
    }))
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
            <label className="field field--full">
              <span>搜索正式文章</span>
              <input
                value={optimizeForm.articleSearch}
                placeholder="输入文章标题，搜索已正式保存的 SEO 文章"
                onFocus={() => setIsOptimizeSearchActive(true)}
                onChange={(event) => updateOptimizeField('articleSearch', event.target.value)}
              />
            </label>
            {isOptimizeSearchActive || optimizeForm.articleSearch ? (
              <div className="rewrite-search-results field--full">
                {isLoadingArticles ? (
                  <div className="task-center-empty">
                    <strong>正在加载正式文章</strong>
                    <p>正在从 Supabase 读取 `generated_articles`，请稍候。</p>
                  </div>
                ) : filteredOptimizeArticles.length ? (
                  filteredOptimizeArticles.map((article) => (
                    <button
                      key={article.id}
                      type="button"
                      className="rewrite-search-item"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setSelectedOptimizeArticle(article)
                        updateOptimizeField('articleSearch', article.title)
                        updateOptimizeField('originalContent', article.fullText)
                        setResult(buildRewriteResultFromSourceArticle(article))
                      }}
                    >
                      <div>
                        <strong>{article.title}</strong>
                        <p>{article.articleType} · {article.keywords.join('、') || '暂无关键词'}</p>
                      </div>
                      <StatusBadge label="已正式保存" tone="green" />
                    </button>
                  ))
                ) : (
                  <div className="task-center-empty">
                    <strong>暂无匹配正式文章</strong>
                    <p>请尝试更换标题关键词，或先在 AI文章生成 页面正式保存文章。</p>
                  </div>
                )}
              </div>
            ) : null}
            {selectedOptimizeArticle ? (
              <div className="selected-article-card field--full">
                <div>
                  <strong>{selectedOptimizeArticle.title}</strong>
                  <p>{selectedOptimizeArticle.articleType} · {selectedOptimizeArticle.keywords.join('、') || '暂无关键词'}</p>
                </div>
                <button
                  type="button"
                  className="button button--text selected-article-card__remove"
                  onClick={() => {
                    setSelectedOptimizeArticle(null)
                    updateOptimizeField('articleSearch', '')
                    updateOptimizeField('originalContent', '')
                  }}
                >
                  取消选择
                </button>
              </div>
            ) : null}
            <label className="field field--full">
              <span>手动输入或粘贴文章内容</span>
              <textarea
                rows={6}
                placeholder="如果不选择系统文章，也可以直接粘贴需要优化的文章内容"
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
                placeholder="例如：希望文章更偏官网转化，突出敏感肌适用人群和温和补水卖点，减少广告感，增加专业可信表达。"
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
                placeholder="请输入需要强化的关键词，多个关键词用逗号分隔"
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
            <button type="button" className="button button--primary" onClick={handleOptimize}>
              开始优化
            </button>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="内容再利用" description="把已有 SEO 文章改写成适合其他渠道的内容版本。">
          <div className="form-grid">
            <label className="field field--full">
              <span>搜索正式文章</span>
              <input
                value={repurposeForm.articleSearch}
                placeholder="输入文章标题，搜索已正式保存的 SEO 文章"
                onFocus={() => setIsRepurposeSearchActive(true)}
                onChange={(event) => updateRepurposeField('articleSearch', event.target.value)}
              />
            </label>
            {isRepurposeSearchActive || repurposeForm.articleSearch ? (
              <div className="rewrite-search-results field--full">
                {isLoadingArticles ? (
                  <div className="task-center-empty">
                    <strong>正在加载正式文章</strong>
                    <p>正在从 Supabase 读取 `generated_articles`，请稍候。</p>
                  </div>
                ) : filteredRepurposeArticles.length ? (
                  filteredRepurposeArticles.map((article) => (
                    <button
                      key={article.id}
                      type="button"
                      className="rewrite-search-item"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setSelectedRepurposeArticle(article)
                        updateRepurposeField('articleSearch', article.title)
                        updateRepurposeField('originalContent', article.fullText)
                        setResult(buildRewriteResultFromSourceArticle(article))
                      }}
                    >
                      <div>
                        <strong>{article.title}</strong>
                        <p>{article.articleType} · {article.keywords.join('、') || '暂无关键词'}</p>
                      </div>
                      <StatusBadge label="已正式保存" tone="green" />
                    </button>
                  ))
                ) : (
                  <div className="task-center-empty">
                    <strong>暂无匹配正式文章</strong>
                    <p>请尝试更换标题关键词，或先在 AI文章生成 页面正式保存文章。</p>
                  </div>
                )}
              </div>
            ) : null}
            {selectedRepurposeArticle ? (
              <div className="selected-article-card field--full">
                <div>
                  <strong>{selectedRepurposeArticle.title}</strong>
                  <p>{selectedRepurposeArticle.articleType} · {selectedRepurposeArticle.keywords.join('、') || '暂无关键词'}</p>
                </div>
                <button
                  type="button"
                  className="button button--text selected-article-card__remove"
                  onClick={() => {
                    setSelectedRepurposeArticle(null)
                    updateRepurposeField('articleSearch', '')
                    updateRepurposeField('originalContent', '')
                  }}
                >
                  取消选择
                </button>
              </div>
            ) : null}
            <label className="field field--full">
              <span>手动输入或粘贴原始内容</span>
              <textarea
                rows={6}
                placeholder="如果不选择系统文章，也可以直接粘贴需要再利用的文章内容"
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
                placeholder="例如：希望改写成适合小红书发布的种草笔记，语气更亲和，突出秋冬补水场景和使用体验。"
                value={repurposeForm.requestDescription}
                onChange={(event) => handleRepurposeRequestChange(event.target.value)}
              />
              <span className="field__counter">{repurposeForm.requestDescription.length}/200</span>
            </label>
            <label className="field">
              <span>目标渠道</span>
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
                placeholder="例如：对敏感肌护肤感兴趣的消费者，或企业内容运营人员"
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
                placeholder="请输入希望保留的关键词，多个关键词用逗号分隔"
                value={repurposeForm.keepKeywords}
                onChange={(event) => updateRepurposeField('keepKeywords', event.target.value)}
              />
            </label>
          </div>
          <div className="workspace-action-bar workspace-action-bar--inline">
            <button type="button" className="button button--primary" onClick={handleRepurpose}>
              生成再利用内容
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
        description="展示改写后的标题、优化说明、正文和渠道适配建议。"
        aside={
          <div className="inline-actions">
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={() => void handleSaveDraft()}
              disabled={actionLoadingKey === 'draft'}
            >
              {actionLoadingKey === 'draft' ? '保存中...' : '保存草稿'}
            </button>
            <button
              type="button"
              className="button button--primary button--small"
              onClick={() => void handleFormalSave()}
              disabled={actionLoadingKey === 'article'}
            >
              {actionLoadingKey === 'article' ? '保存中...' : '正式保存'}
            </button>
            <button type="button" className="button button--secondary button--small" onClick={handleCopyResult}>
              复制内容
            </button>
          </div>
        }
      >
        <article className="article-preview">
          <h1>{result.title}</h1>
          <p className="article-preview__lead">{result.summary}</p>
          {result.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </article>
        <div className="result-grid">
          <div className="result-card result-card--green">
            <strong>关键词覆盖提示</strong>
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
      </SectionCard>
    </div>
  )

  return (
    <WorkspaceLayout
      title="智能改写中心"
      subtitle="工作台模式：左侧配置优化目标与再利用参数，右侧实时展示 mock 改写结果。"
      statusLabel={saveStatus}
      pageHeader={{
        className: 'workspace-title-banner--rewrite-center',
        eyebrow: 'REWRITE CENTER',
        title: '智能改写中心',
        description: '对正式保存的 SEO 文章进行质量优化或多渠道再利用，也支持手动粘贴内容进行改写。',
      }}
      left={leftPanel}
      right={rightPanel}
    />
  )
}

export default RewriteCenter
