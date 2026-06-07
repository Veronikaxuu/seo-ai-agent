import dotenv from 'dotenv'

dotenv.config()

const DEFAULT_BASE_URL = 'https://api.deepseek.com'
const DEFAULT_MODEL = 'deepseek-chat'

function createDeepSeekError(message, status = 500, rawPreview = undefined) {
  const error = new Error(message)
  error.status = status
  error.rawPreview = rawPreview
  return error
}

export function getDeepSeekConfig() {
  const provider = process.env.AI_PROVIDER || 'deepseek'
  const apiKey = process.env.DEEPSEEK_API_KEY ?? ''
  const baseUrl = process.env.DEEPSEEK_BASE_URL || DEFAULT_BASE_URL
  const model = process.env.DEEPSEEK_MODEL || DEFAULT_MODEL

  return {
    provider,
    apiKey,
    hasApiKey: Boolean(apiKey),
    baseUrl,
    model,
  }
}

export function ensureDeepSeekApiKey() {
  const { apiKey } = getDeepSeekConfig()

  if (!apiKey) {
    throw new Error('Missing DEEPSEEK_API_KEY environment variable.')
  }

  return apiKey
}

function normalizeTextList(values) {
  if (!Array.isArray(values)) {
    return []
  }

  return values
    .map((value) => String(value ?? '').trim())
    .filter(Boolean)
    .slice(0, 12)
}

function truncateText(value, maxLength) {
  const text = String(value ?? '').trim()

  if (!text) {
    return ''
  }

  if (text.length <= maxLength) {
    return text
  }

  return `${text.slice(0, maxLength)}...`
}

function cleanStandalonePlaceholderHeadings(content) {
  const rawContent = String(content ?? '').replace(/\r\n/g, '\n').trim()

  if (!rawContent) {
    return ''
  }

  const cleaned = rawContent
    .split('\n')
    .filter((line) => {
      return !/^(?:#{1,6}\s*)?(?:正文内容\s*\d+|正文预览|CTA|内容预览|正文结构|结构标题|模块\s*\d+|section\s*\d+|content\s*\d+)\s*$/i.test(
        line.trim(),
      )
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return cleaned
}

function summarizeSelectedSources(selectedSources) {
  if (!Array.isArray(selectedSources) || selectedSources.length === 0) {
    return '无可用资料来源。请谨慎生成，不要编造无法确认的事实。'
  }

  return selectedSources
    .slice(0, 5)
    .map((source, index) => {
      const sourceKeywords = normalizeTextList(source?.keywords).join('、') || '无'
      const summary = truncateText(source?.parsed_summary, 400) || '无摘要'
      const rawContent = truncateText(source?.raw_content, 1200) || '无正文原文'

      return [
        `资料 ${index + 1}`,
        `名称：${source?.name || '未命名资料'}`,
        `来源类型：${source?.source_type || '未知'}`,
        `来源分类：${source?.source_category || '未知'}`,
        `关键词：${sourceKeywords}`,
        `摘要：${summary}`,
        `原文节选：${rawContent}`,
      ].join('\n')
    })
    .join('\n\n')
}

function buildOptimizationGoalText(goals) {
  const normalizedGoals = normalizeTextList(goals)
  return normalizedGoals.length > 0 ? normalizedGoals.join('、') : '提升专业度、结构清晰度、关键词覆盖和转化感'
}

function buildAnalyzeSourcePrompt(payload) {
  const userKeywords = normalizeTextList(payload?.userKeywords)
  const sourceType = payload?.sourceType === 'file' ? 'file' : payload?.sourceType === 'website' ? 'website' : 'article'
  const isFileSource = sourceType === 'file'
  const isWebsiteSource = sourceType === 'website'
  const systemPrompt = [
    isWebsiteSource
      ? '你是一名企业知识库资料分析助手，擅长将企业官网、产品页、博客页和竞品页面解析为可复用的企业知识资料。'
      : isFileSource
      ? '你是一名企业知识库资料分析助手，擅长将公司资料、产品资料、FAQ、服务说明和品牌资料解析为可复用的企业知识资料。'
      : '你是一名企业知识库资料分析助手，擅长将公众号文章、行业文章和竞品内容解析为可复用的企业知识资料。',
    isWebsiteSource
      ? '你的任务是基于用户提供的网页正文，提取结构化结论，供后续 SEO 内容生产与企业知识库建设使用。'
      : isFileSource
      ? '你的任务是基于用户提供的资料正文，提取结构化结论，供后续 SEO 内容生产与企业知识库建设使用。'
      : '你的任务是基于用户提供的文章正文，提取结构化结论，供后续 SEO 内容生产与知识库建设使用。',
    '你必须只返回合法 JSON，不要输出 Markdown 代码块，不要输出解释文字，不要输出 JSON 以外的任何内容。',
    isWebsiteSource
      ? '不要生成完整文章，不要编造网页中未出现的企业事实、产品信息、价格、资质、案例或数据。'
      : isFileSource
      ? '不要生成完整文章，不要编造用户未提供的产品事实、价格、认证、参数、案例或结论。'
      : '不要生成完整文章，不要编造用户未提供的具体事实、数据、品牌信息、案例或结论。',
    '所有输出必须是中文。',
  ].join('\n')

  const userPrompt = [
    `请根据以下${isWebsiteSource ? '网页' : isFileSource ? '资料' : '文章'}信息完成结构化解析，并严格返回 JSON 对象。`,
    '',
    '返回 JSON 字段必须固定为：',
    '{',
    '  "sourceCategory": string,',
    '  "summary": string,',
    '  "coreInsights": string[],',
    '  "keywords": string[],',
    '  "reusableTopics": string[],',
    '  "valueTags": string[],',
    '  "suggestedArticleTypes": string[],',
    '  "confidence": number',
    '}',
    '',
    '字段要求：',
    '- sourceCategory：根据正文内容判断最适合的知识库归类，优先沿用用户提供的资料类型对应分类；只能输出简短中文分类名称。',
    `- summary：输出 1 到 2 句中文${isWebsiteSource ? '页面' : isFileSource ? '资料' : '文章'}摘要。`,
    `- coreInsights：输出 3 到 5 条${isWebsiteSource || isFileSource ? '核心信息' : '核心观点'}。`,
    `- keywords：输出 4 到 8 个${isWebsiteSource ? '页面关键词' : isFileSource ? '资料关键词' : '行业关键词'}，优先保留用户提供关键词并补充必要关键词。`,
    '- reusableTopics：输出 3 到 5 个适合后续内容生成的可复用选题。',
    '- valueTags：输出 2 到 5 个参考价值标签，例如行业趋势、竞品参考、案例素材、用户洞察。',
    `- suggestedArticleTypes：输出 2 到 5 个适合后续生成的文章类型，例如${
      isWebsiteSource
        ? '品牌介绍、产品介绍、FAQ、解决方案、案例解析'
        : isFileSource
          ? '产品介绍、FAQ、服务说明、案例解析'
          : '行业趋势解读、产品对比、FAQ、案例分析'
    }。`,
    '- confidence：输出 0 到 100 之间的整数。',
    '',
    `${isWebsiteSource ? '页面来源名称' : isFileSource ? '资料来源名称' : '文章来源名称'}：${payload?.sourceName || '未提供'}`,
    `${isWebsiteSource ? '网页链接' : isFileSource ? '文件链接' : '文章链接'}：${payload?.sourceUrl || '未提供'}`,
    `${isWebsiteSource ? '页面标题' : isFileSource ? '资料标题' : '文章标题'}：${payload?.title || '未提供'}`,
    `用户关键词：${userKeywords.join('、') || '无'}`,
    `资料类型：${payload?.sourceCategory || '未提供'}`,
    '',
    `${isWebsiteSource ? '网页正文' : isFileSource ? '资料正文' : '文章正文'}：`,
    truncateText(payload?.rawContent, 12000) || '无正文内容',
  ].join('\n')

  return {
    systemPrompt,
    userPrompt,
  }
}

function buildGenerateArticlePrompt(payload) {
  const primaryKeywords = normalizeTextList(payload?.primaryKeywords)
  const secondaryKeywords = normalizeTextList(payload?.secondaryKeywords)
  const semanticKeywords = normalizeTextList(payload?.semanticKeywords)
  const longTailKeywords = normalizeTextList(payload?.longTailKeywords)
  const structureOptions = payload?.structureOptions ?? {}
  const sourceContext = summarizeSelectedSources(payload?.selectedSources)

  const systemPrompt = [
    '你是一名企业级中文 SEO 内容写作助手。',
    '你的任务是基于用户提供的结构化需求和资料来源，生成一篇可用于网站内容生产的中文文章。',
    '你必须只返回合法 JSON，不要输出 Markdown 代码块，不要输出解释文字，不要输出 JSON 以外的任何内容。',
    '如果资料中没有明确事实，不要编造具体数据、案例、客户名称、年份结论或无法验证的承诺。',
    '文章要尽量使用自然中文，兼顾 SEO 与可读性。',
    '正文必须面向真实读者，不要暴露提示词结构、字段名、模块名或内部占位说明。',
  ].join('\n')

  const userPrompt = [
    '请根据以下信息生成文章，并严格返回 JSON 对象。',
    '',
    '返回 JSON 字段必须固定为：',
    '{',
    '  "title": string,',
    '  "seoTitle": string,',
    '  "metaDescription": string,',
    '  "content": string,',
    '  "primaryKeywords": string[],',
    '  "secondaryKeywords": string[],',
    '  "semanticKeywords": string[],',
    '  "longTailKeywords": string[],',
    '  "score": number,',
    '  "scoreLabel": string,',
    '  "summary": string',
    '}',
    '',
    '写作要求：',
    '- content 字段返回完整中文正文字符串，段落之间用两个换行分隔。',
    '- content 中的小标题必须使用自然语义标题，不要使用“正文内容1 / 正文内容2 / 正文内容X / 正文预览 / CTA”等占位标题。',
    '- 如果需要结尾行动引导，请使用自然标题，例如“选购建议”“使用建议”“总结”“下一步建议”，不要把“CTA”作为独立标题。',
    '- 不要在 content 中出现内部结构提示词、模块编号、字段名解释或 prompt 痕迹。',
    '- score 返回 0 到 100 之间的整数。',
    '- scoreLabel 返回简短中文标签，例如“可发布”“需优化”“优秀”。',
    '- metaDescription 控制在 80 到 140 个中文字符以内。',
    '- summary 提供 1 到 2 句中文摘要。',
    '- 关键词数组必须尽量沿用输入关键词，缺失时返回合理子集。',
    '',
    `文章主题：${payload?.articleTopic || ''}`,
    `文章类型：${payload?.articleType || ''}`,
    `目标受众：${payload?.targetAudience || ''}`,
    `内容简述：${truncateText(payload?.contentBrief, 800) || '无'}`,
    `痛点：${truncateText(payload?.painPoints, 500) || '无'}`,
    `卖点：${truncateText(payload?.sellingPoints, 500) || '无'}`,
    `主关键词：${primaryKeywords.join('、') || '无'}`,
    `次关键词：${secondaryKeywords.join('、') || '无'}`,
    `语义关键词：${semanticKeywords.join('、') || '无'}`,
    `长尾关键词：${longTailKeywords.join('、') || '无'}`,
    `文章长度：${payload?.articleLength || '未指定'}`,
    `语气风格：${payload?.tone || '专业可信'}`,
    `结构要求：引言=${Boolean(structureOptions.includeIntro)}；目录=${Boolean(structureOptions.includeToc)}；结论=${Boolean(structureOptions.includeConclusion)}；CTA=${Boolean(structureOptions.includeCta)}`,
    '',
    '可参考资料：',
    sourceContext,
  ].join('\n')

  return {
    systemPrompt,
    userPrompt,
  }
}

function buildRewriteArticlePrompt(payload) {
  const mode = payload?.mode === 'repurpose' ? 'repurpose' : 'optimize'
  const primaryKeywords = normalizeTextList(payload?.primaryKeywords)
  const secondaryKeywords = normalizeTextList(payload?.secondaryKeywords)
  const optimizationGoals = normalizeTextList(payload?.optimizationGoals)
  const systemPrompt = [
    '你是一名企业级中文内容改写助手，擅长官网 SEO 内容优化与多渠道内容再利用。',
    '你必须严格保留原文核心事实，不得虚构产品功效、参数、价格、认证、案例、客户名称、年份或其他无法从原文确认的信息。',
    '你必须只返回合法 JSON，不要输出 Markdown 代码块，不要输出解释文字，不要输出 JSON 以外的任何内容。',
    '所有输出必须是中文。',
  ].join('\n')

  const modeInstructions =
    mode === 'optimize'
      ? [
          '当前任务模式：内容优化。',
          '请对原文章进行质量提升和 SEO 优化。',
          '重点优化：标题专业度、结构清晰度、关键词覆盖、表达简洁度、转化感和可信度。',
          '输出结果应适合官网 SEO 内容继续发布或二次编辑。',
        ]
      : [
          '当前任务模式：内容再利用。',
          '请将原文章改写成适合目标渠道和输出形式的内容版本。',
          '需要根据目标渠道调整语气、结构、重点和篇幅，但必须保留原文核心事实。',
          '适配目标渠道时，不得虚构具体数据或新增无法确认的信息。',
        ]

  const userPrompt = [
    '请根据以下信息完成改写，并严格返回 JSON 对象。',
    '',
    '返回 JSON 字段必须固定为：',
    '{',
    '  "title": string,',
    '  "summary": string,',
    '  "content": string,',
    '  "optimizationNotes": string[],',
    '  "channelSuggestions": string[],',
    '  "primaryKeywords": string[],',
    '  "secondaryKeywords": string[],',
    '  "score": number,',
    '  "scoreLabel": string',
    '}',
    '',
    '字段要求：',
    '- title：返回中文标题。',
    '- summary：返回 1 到 2 句中文摘要。',
    '- content：返回完整中文正文字符串，段落之间用两个换行分隔。',
    '- optimizationNotes：返回 3 到 5 条中文优化说明或编辑说明。',
    '- channelSuggestions：返回 3 到 5 条中文渠道发布或后续编辑建议。',
    '- primaryKeywords 与 secondaryKeywords：优先沿用输入关键词，没有则从原文中提取合理结果。',
    '- score：返回 0 到 100 之间的整数。',
    '- scoreLabel：返回简短中文标签，例如“可发布”“需优化”“优秀”。',
    '',
    ...modeInstructions,
    '',
    `原文标题：${payload?.sourceTitle || '未提供'}`,
    `原文类型：${payload?.articleType || '未提供'}`,
    `改写要求：${truncateText(payload?.rewriteRequirement, 800) || '无'}`,
    `优化目标：${buildOptimizationGoalText(optimizationGoals)}`,
    `改写强度：${payload?.rewriteStrength || '中度'}`,
    `语气风格：${payload?.tone || '专业可信'}`,
    `目标渠道：${payload?.targetChannel || '未指定'}`,
    `输出形式：${payload?.outputFormat || '未指定'}`,
    `输出长度：${payload?.outputLength || '未指定'}`,
    `主关键词：${primaryKeywords.join('、') || '无'}`,
    `次关键词：${secondaryKeywords.join('、') || '无'}`,
    '',
    '原文内容：',
    truncateText(payload?.sourceContent, 8000) || '无原文内容',
  ].join('\n')

  return {
    systemPrompt,
    userPrompt,
  }
}

export function getMockArticleResponse() {
  return {
    title: 'AI生成文章测试标题',
    seoTitle: 'AI生成文章测试标题',
    metaDescription: '这是一段 AI 生成的 Meta Description 测试内容。',
    content: '这是一段来自本地 AI 服务的 mock 文章内容。',
    primaryKeywords: ['测试关键词'],
    secondaryKeywords: ['SEO内容'],
    longTailKeywords: ['如何生成SEO文章'],
    semanticKeywords: ['内容生成', '官网SEO'],
    score: 86,
    scoreLabel: '可发布',
    summary: '这是一段用于测试服务端文章生成链路的摘要内容。',
  }
}

export function getMockRewriteResponse(payload = {}) {
  const mode = payload?.mode === 'repurpose' ? 'repurpose' : 'optimize'
  const primaryKeywords = normalizeTextList(payload?.primaryKeywords)
  const secondaryKeywords = normalizeTextList(payload?.secondaryKeywords)
  const sourceTitle = String(payload?.sourceTitle || '测试文章').trim()
  const targetChannel = String(payload?.targetChannel || '目标渠道').trim()
  const outputFormat = String(payload?.outputFormat || '目标形式').trim()

  if (mode === 'repurpose') {
    return {
      title: `${sourceTitle}·${targetChannel}${outputFormat}版`,
      summary: '这是一段用于测试内容再利用链路的 mock 摘要，已按目标渠道进行了表达调整。',
      content: '这是一段来自本地 AI 服务的 mock 再利用内容。\n\n它用于验证智能改写中心在 repurpose 模式下的服务端返回结构。',
      optimizationNotes: ['已调整为目标渠道语气', '已保留原文核心事实', '建议发布前补充品牌化细节'],
      channelSuggestions: [`适合发布到${targetChannel || '目标渠道'}`, '可继续压缩为更短版本', '建议补充结尾行动引导'],
      primaryKeywords: primaryKeywords.length > 0 ? primaryKeywords : ['测试主关键词'],
      secondaryKeywords: secondaryKeywords.length > 0 ? secondaryKeywords : ['测试次关键词'],
      score: 84,
      scoreLabel: '可发布',
    }
  }

  return {
    title: `${sourceTitle}优化版`,
    summary: '这是一段用于测试内容优化链路的 mock 摘要，已补充 SEO 和结构优化说明。',
    content: '这是一段来自本地 AI 服务的 mock 优化内容。\n\n它用于验证智能改写中心在 optimize 模式下的服务端返回结构。',
    optimizationNotes: ['已提升标题专业度', '已优化结构层次', '已增强关键词覆盖'],
    channelSuggestions: ['适合继续发布到官网', '可继续拆分为 FAQ', '建议复查标题与摘要长度'],
    primaryKeywords: primaryKeywords.length > 0 ? primaryKeywords : ['测试主关键词'],
    secondaryKeywords: secondaryKeywords.length > 0 ? secondaryKeywords : ['测试次关键词'],
    score: 88,
    scoreLabel: '可发布',
  }
}

function normalizeAnalyzeSourcePayload(payload, fallbackInput = {}) {
  const keywords = [...new Set([...normalizeTextList(fallbackInput?.userKeywords), ...normalizeTextList(payload?.keywords)])].slice(0, 12)
  const coreInsights = normalizeTextList(payload?.coreInsights).slice(0, 6)
  const reusableTopics = normalizeTextList(payload?.reusableTopics).slice(0, 6)
  const valueTags = normalizeTextList(payload?.valueTags).slice(0, 6)
  const suggestedArticleTypes = normalizeTextList(payload?.suggestedArticleTypes).slice(0, 6)
  const confidenceValue = Number(payload?.confidence)
  const confidence = Number.isFinite(confidenceValue) ? Math.max(0, Math.min(100, Math.round(confidenceValue))) : 80

  return {
    sourceCategory: String(payload?.sourceCategory || fallbackInput?.sourceCategory || '行业与趋势资料').trim(),
    summary: truncateText(payload?.summary || '', 220),
    coreInsights: coreInsights.length > 0 ? coreInsights : ['已完成基础解析，建议人工复核后纳入知识库。'],
    keywords,
    reusableTopics: reusableTopics.length > 0 ? reusableTopics : ['基于该资料延展行业趋势解读', '提炼为企业内容选题方向'],
    valueTags: valueTags.length > 0 ? valueTags : ['行业参考'],
    suggestedArticleTypes:
      suggestedArticleTypes.length > 0 ? suggestedArticleTypes : ['行业趋势解读', '专题分析', 'FAQ'],
    confidence,
  }
}

export function extractJsonString(text) {
  const rawText = String(text ?? '').trim()

  if (!rawText) {
    throw new Error('DeepSeek returned empty content.')
  }

  const fencedMatch = rawText.match(/```json\s*([\s\S]*?)```/i) || rawText.match(/```\s*([\s\S]*?)```/i)
  const cleanedText = fencedMatch ? fencedMatch[1].trim() : rawText
  const firstBraceIndex = cleanedText.indexOf('{')
  const lastBraceIndex = cleanedText.lastIndexOf('}')

  if (firstBraceIndex === -1 || lastBraceIndex === -1 || lastBraceIndex < firstBraceIndex) {
    return cleanedText
  }

  return cleanedText.slice(firstBraceIndex, lastBraceIndex + 1)
}

export function createRawPreview(text) {
  return truncateText(String(text ?? '').replace(/\s+/g, ' '), 300)
}

function normalizeRewritePayload(payload, fallbackInput = {}) {
  const primaryKeywords =
    normalizeTextList(payload?.primaryKeywords).length > 0
      ? normalizeTextList(payload?.primaryKeywords)
      : normalizeTextList(fallbackInput?.primaryKeywords)
  const secondaryKeywords =
    normalizeTextList(payload?.secondaryKeywords).length > 0
      ? normalizeTextList(payload?.secondaryKeywords)
      : normalizeTextList(fallbackInput?.secondaryKeywords)
  const optimizationNotes = normalizeTextList(payload?.optimizationNotes)
  const channelSuggestions = normalizeTextList(payload?.channelSuggestions)
  const scoreValue = Number(payload?.score)
  const safeScore = Number.isFinite(scoreValue) ? Math.max(0, Math.min(100, Math.round(scoreValue))) : 80
  const fallbackTitle =
    fallbackInput?.mode === 'repurpose'
      ? `${fallbackInput?.sourceTitle || '未命名文章'}再利用版`
      : `${fallbackInput?.sourceTitle || '未命名文章'}优化版`

  return {
    title: String(payload?.title || fallbackTitle).trim(),
    summary: truncateText(payload?.summary || '', 180),
    content: String(payload?.content || '').trim(),
    optimizationNotes: optimizationNotes.length > 0 ? optimizationNotes : ['已完成基础改写，建议发布前再人工复查。'],
    channelSuggestions: channelSuggestions.length > 0 ? channelSuggestions : ['建议根据实际发布渠道补充最终细节。'],
    primaryKeywords,
    secondaryKeywords,
    score: safeScore,
    scoreLabel: String(payload?.scoreLabel || '可发布').trim(),
  }
}

export function normalizeGeneratedArticlePayload(payload, fallbackInput = {}) {
  const primaryKeywords =
    normalizeTextList(payload?.primaryKeywords).length > 0
      ? normalizeTextList(payload?.primaryKeywords)
      : normalizeTextList(fallbackInput?.primaryKeywords)
  const secondaryKeywords =
    normalizeTextList(payload?.secondaryKeywords).length > 0
      ? normalizeTextList(payload?.secondaryKeywords)
      : normalizeTextList(fallbackInput?.secondaryKeywords)
  const semanticKeywords =
    normalizeTextList(payload?.semanticKeywords).length > 0
      ? normalizeTextList(payload?.semanticKeywords)
      : normalizeTextList(fallbackInput?.semanticKeywords)
  const longTailKeywords =
    normalizeTextList(payload?.longTailKeywords).length > 0
      ? normalizeTextList(payload?.longTailKeywords)
      : normalizeTextList(fallbackInput?.longTailKeywords)
  const scoreValue = Number(payload?.score)
  const safeScore = Number.isFinite(scoreValue) ? Math.max(0, Math.min(100, Math.round(scoreValue))) : 80

  const cleanedContent = cleanStandalonePlaceholderHeadings(payload?.content || '')

  return {
    title: String(payload?.title || fallbackInput?.articleTopic || '未命名文章').trim(),
    seoTitle: String(payload?.seoTitle || payload?.title || fallbackInput?.articleTopic || '未命名文章').trim(),
    metaDescription: truncateText(payload?.metaDescription || payload?.summary || '', 140),
    content: cleanedContent,
    primaryKeywords,
    secondaryKeywords,
    semanticKeywords,
    longTailKeywords,
    score: safeScore,
    scoreLabel: String(payload?.scoreLabel || '可发布').trim(),
    summary: truncateText(payload?.summary || payload?.metaDescription || '', 180),
  }
}

async function requestDeepSeekJson({ systemPrompt, userPrompt }) {
  const config = getDeepSeekConfig()
  const apiKey = ensureDeepSeekApiKey()
  const response = await fetch(`${config.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.7,
      response_format: {
        type: 'json_object',
      },
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    }),
  })

  const responseText = await response.text()

  if (!response.ok) {
    let message = `DeepSeek API request failed with status ${response.status}.`

    try {
      const parsed = JSON.parse(responseText)
      message = parsed?.error?.message || parsed?.message || message
    } catch {
      // Keep the fallback message when the response is not JSON.
    }

    if (response.status === 402 && /insufficient balance/i.test(message)) {
      throw createDeepSeekError('AI 服务余额不足，请检查 DeepSeek 账户额度。', 402, createRawPreview(responseText))
    }

    throw createDeepSeekError(message, response.status, createRawPreview(responseText))
  }

  let parsedResponse

  try {
    parsedResponse = JSON.parse(responseText)
  } catch {
    throw createDeepSeekError('Failed to parse DeepSeek API response as JSON.', 502, createRawPreview(responseText))
  }

  return parsedResponse?.choices?.[0]?.message?.content
}

export async function generateArticleWithDeepSeek(payload) {
  const { systemPrompt, userPrompt } = buildGenerateArticlePrompt(payload)
  const messageContent = await requestDeepSeekJson({ systemPrompt, userPrompt })
  const jsonString = extractJsonString(messageContent)

  try {
    const articlePayload = JSON.parse(jsonString)
    return normalizeGeneratedArticlePayload(articlePayload, payload)
  } catch {
    throw createDeepSeekError('Failed to parse article JSON returned by DeepSeek.', 502, createRawPreview(messageContent))
  }
}

export async function rewriteArticleWithDeepSeek(payload) {
  const { systemPrompt, userPrompt } = buildRewriteArticlePrompt(payload)
  const messageContent = await requestDeepSeekJson({ systemPrompt, userPrompt })
  const jsonString = extractJsonString(messageContent)

  try {
    const rewritePayload = JSON.parse(jsonString)
    return normalizeRewritePayload(rewritePayload, payload)
  } catch {
    throw createDeepSeekError('Failed to parse rewrite JSON returned by DeepSeek.', 502, createRawPreview(messageContent))
  }
}

export async function analyzeSourceWithDeepSeek(payload) {
  const { systemPrompt, userPrompt } = buildAnalyzeSourcePrompt(payload)
  const messageContent = await requestDeepSeekJson({ systemPrompt, userPrompt })
  const jsonString = extractJsonString(messageContent)

  try {
    const sourcePayload = JSON.parse(jsonString)
    return normalizeAnalyzeSourcePayload(sourcePayload, payload)
  } catch {
    throw createDeepSeekError('Failed to parse source analysis JSON returned by DeepSeek.', 502, createRawPreview(messageContent))
  }
}
