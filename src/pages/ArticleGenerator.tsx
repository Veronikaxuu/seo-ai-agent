import { useMemo, useState } from 'react'
import SectionCard from '../components/SectionCard'
import WorkspaceLayout from '../components/WorkspaceLayout'
import {
  articleLengthOptions,
  articleStyleOptions,
  articleTypeOptions,
  channelOptions,
  defaultArticlePreview,
  generatedArticlePreview,
  keywordRecommendationTags,
  knowledgeSourceOptions,
  objectTypeOptions,
  purposeOptions,
  titleModeOptions,
  type ArticlePreviewData,
} from '../data/mockData'
import {
  createArticleDraft,
  createArticleTaskTemplate,
  createGeneratedArticle,
} from '../lib/articleGeneration'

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
  taskTitle: '玻尿酸保湿精华液产品介绍',
  selectedSources: [],
  objectType: '产品',
  objectName: '玻尿酸保湿精华液',
  articleTopic: '玻尿酸保湿精华液产品介绍',
  audience: '关注补水修护的敏感肌用户，以及需要构建官网内容的内容运营人员',
  contentBrief:
    '围绕玻尿酸保湿精华液，介绍它适合敏感肌和秋冬干燥肌使用，突出温和补水、修护屏障和日常护理场景。',
  painPoints: '官网只有详情页，没有可检索、可承接转化的内容文章',
  sellingPoints: '高保湿、温和配方、轻薄肤感、可与修护流程配合使用',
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
  primaryKeyword: '玻尿酸保湿精华液',
  secondaryKeywords: '敏感肌补水精华, 保湿精华液推荐',
  semanticKeywords: '补水修护, 玻尿酸精华功效, 精华液使用方法',
  longTailKeywords: '玻尿酸保湿精华液适合敏感肌吗, 秋冬补水精华怎么选',
  semanticMode: 'auto',
  longTailMode: 'auto',
}

const articlePreviewLead =
  '本文基于企业官网资料、产品介绍文档与行业内容进行 mock 生成，用于模拟官网 SEO 文章的结构与表达方式。'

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
  return articlePreview.sections.flatMap((section) => section.paragraphs)
}

function buildFullText(title: string, articlePreview: ArticlePreviewData): string {
  return [title, articlePreviewLead, ...articlePreview.sections.flatMap((section) => [section.heading, ...section.paragraphs]), 'CTA', articlePreview.cta].join(
    '\n\n',
  )
}

function ArticleGenerator() {
  const [form, setForm] = useState<GeneratorForm>(initialForm)
  const [articlePreview, setArticlePreview] = useState<ArticlePreviewData>(defaultArticlePreview)
  const [saveStatus, setSaveStatus] = useState('已保存')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [templateName, setTemplateName] = useState('保湿精华液产品介绍模板')
  const [fileSearchQuery, setFileSearchQuery] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [painPointsExpanded, setPainPointsExpanded] = useState(false)
  const [sellingPointsExpanded, setSellingPointsExpanded] = useState(false)
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null)
  const [lastSavedTemplateId, setLastSavedTemplateId] = useState<string | null>(null)
  const [lastSavedDraftId, setLastSavedDraftId] = useState<string | null>(null)

  const linkedSourceCount = form.selectedSources.length
  const generatedTitle = form.titleMode === '手动输入' && form.manualTitle ? form.manualTitle : form.taskTitle
  const titleLength = articlePreview.titleTag.length
  const metaLength = articlePreview.metaDescription.length
  const primaryKeywords = useMemo(() => splitKeywords(form.primaryKeyword), [form.primaryKeyword])
  const secondaryKeywords = useMemo(() => splitKeywords(form.secondaryKeywords), [form.secondaryKeywords])
  const semanticKeywords = useMemo(() => splitKeywords(form.semanticKeywords), [form.semanticKeywords])
  const longTailKeywords = useMemo(() => splitKeywords(form.longTailKeywords), [form.longTailKeywords])
  const allKeywords = useMemo(
    () => [...new Set([...primaryKeywords, ...secondaryKeywords, ...semanticKeywords, ...longTailKeywords])],
    [longTailKeywords, primaryKeywords, secondaryKeywords, semanticKeywords],
  )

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

  const contentSnapshot = {
    title: generatedTitle,
    sourceCategories: form.selectedSources,
    selectedFiles,
    articleLead: articlePreviewLead,
    articlePreview,
    keywordGroups: {
      primaryKeywords,
      secondaryKeywords,
      semanticKeywords,
      longTailKeywords,
    },
    allKeywords,
  }

  const handleGenerate = () => {
    setArticlePreview({
      ...generatedArticlePreview,
      titleTag:
        form.titleMode === '手动输入' && form.manualTitle
          ? form.manualTitle
          : generatedArticlePreview.titleTag,
    })
    setSaveStatus('已保存')
    showToast('文章已生成')
  }

  const handleSaveDraft = async () => {
    setActionLoadingKey('draft')

    try {
      const draft = await createArticleDraft({
        title: generatedTitle,
        articleType: form.articleType,
        taskTemplateId: lastSavedTemplateId,
        titleTag: articlePreview.titleTag,
        metaDescription: articlePreview.metaDescription,
        summary: articlePreview.seoSummary,
        previewBody: buildPreviewBody(articlePreview),
        fullText: buildFullText(generatedTitle, articlePreview),
        seoScore: articlePreview.seoScore,
        seoState: articlePreview.seoState,
        seoSummary: articlePreview.seoSummary,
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
    setActionLoadingKey('article')

    try {
      await createGeneratedArticle({
        title: generatedTitle,
        articleType: form.articleType,
        keywords: allKeywords,
        titleTag: articlePreview.titleTag,
        metaDescription: articlePreview.metaDescription,
        summary: articlePreview.seoSummary,
        previewBody: buildPreviewBody(articlePreview),
        bodySections: articlePreview.sections.map((section) => ({
          heading: section.heading,
          paragraphs: section.paragraphs,
        })),
        fullText: buildFullText(generatedTitle, articlePreview),
        seoScore: articlePreview.seoScore,
        seoState: articlePreview.seoState,
        seoSummary: articlePreview.seoSummary,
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
    const fullText = [
      generatedTitle,
      ...articlePreview.sections.flatMap((section) => [section.heading, ...section.paragraphs]),
      articlePreview.cta,
    ].join('\n\n')

    try {
      await navigator.clipboard.writeText(fullText)
    } catch {
      // Ignore clipboard errors in the mock demo and still show success feedback.
    }

    showToast('已复制全文。')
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
            <input value={form.objectName} onChange={(event) => updateField('objectName', event.target.value)} />
          </label>

          <label className="field field--full">
            <span>文章主题</span>
            <input
              value={form.articleTopic}
              onChange={(event) => {
                updateField('articleTopic', event.target.value)
                updateField('taskTitle', event.target.value)
              }}
            />
          </label>

          <label className="field field--full">
            <span>目标受众</span>
            <textarea rows={3} value={form.audience} onChange={(event) => updateField('audience', event.target.value)} />
          </label>

          <label className="field field--full">
            <span>内容 Brief</span>
            <textarea
              rows={3}
              value={form.contentBrief}
              placeholder="例如：围绕玻尿酸保湿精华液，介绍它适合敏感肌和秋冬干燥肌使用，突出温和补水、修护屏障和日常护理场景。"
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
                placeholder="例如：用户不知道如何选择适合敏感肌的补水精华；担心产品刺激；秋冬皮肤干燥起皮。"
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
                placeholder="例如：高保湿、温和配方、轻薄肤感、可与修护流程配合使用。"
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
              <input value={form.manualTitle} onChange={(event) => updateField('manualTitle', event.target.value)} />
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
              placeholder="关键词用逗号分隔，最多输入3个关键词"
              onChange={(event) => updateField('primaryKeyword', event.target.value)}
            />
          </label>
          <label className="field field--full">
            <span>次核心关键词</span>
            <textarea
              rows={2}
              value={form.secondaryKeywords}
              placeholder="关键词用逗号分隔，最多输入3个关键词"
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
                placeholder="请输入语义扩展词，用逗号分隔"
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
                placeholder="请输入长尾关键词，用逗号分隔"
                onChange={(event) => updateField('longTailKeywords', event.target.value)}
              />
            )}
          </div>
          <div className="field field--full">
            <div className="field__row">
              <span>AI 推荐关键词</span>
              <button type="button" className="button button--secondary button--small">
                AI 推荐关键词
              </button>
            </div>
            <div className="chip-group">
              {keywordRecommendationTags.map((item) => (
                <button key={item} type="button" className="chip" onClick={() => appendRecommendedKeyword(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="workspace-action-bar">
        <button type="button" className="button button--primary" onClick={handleGenerate}>
          生成文章
        </button>
        <button type="button" className="button button--secondary" onClick={() => setIsTemplateModalOpen(true)}>
          保存任务模板
        </button>
      </div>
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
        description={articlePreview.seoSummary}
        aside={<span className="score-pill">{articlePreview.seoScore}% 良好</span>}
      >
        <div className="seo-score-panel" />
      </SectionCard>

      <SectionCard title="SEO 信息" description="编辑 Title Tag 和 Meta Description，模拟上线前优化流程。">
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
      </SectionCard>

      <SectionCard
        title="文章预览"
        description={`当前任务：${generatedTitle} · 预计字数 ${articlePreview.wordCount}`}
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
            <a className="button button--secondary button--small" href="#rewrite-center">
              进入智能改写
            </a>
          </div>
        }
      >
        <article className="article-preview">
          <h1>{generatedTitle}</h1>
          <p className="article-preview__lead">
            {articlePreviewLead}
          </p>
          {articlePreview.sections.map((section) => (
            <section key={section.heading} className="article-preview__section">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
          <div className="article-preview__cta">
            <strong>CTA</strong>
            <p>{articlePreview.cta}</p>
          </div>
        </article>

        <div className="preview-toolbar">
          <button type="button" className="button button--secondary button--small" onClick={handleCopyFullText}>
            复制全文
          </button>
        </div>
      </SectionCard>
    </div>
  )

  return (
    <>
      <WorkspaceLayout
        title={form.taskTitle}
        subtitle="工作台模式：左侧配置文章参数与知识来源，右侧实时查看 mock 生成结果。"
        statusLabel={saveStatus}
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
                placeholder="例如：保湿精华液产品介绍模板"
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
    </>
  )
}

export default ArticleGenerator
