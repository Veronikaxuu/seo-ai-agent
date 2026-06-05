import dotenv from 'dotenv'

dotenv.config()

const DEFAULT_BASE_URL = 'https://api.deepseek.com'
const DEFAULT_MODEL = 'deepseek-chat'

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

  return {
    title: String(payload?.title || fallbackInput?.articleTopic || '未命名文章').trim(),
    seoTitle: String(payload?.seoTitle || payload?.title || fallbackInput?.articleTopic || '未命名文章').trim(),
    metaDescription: truncateText(payload?.metaDescription || payload?.summary || '', 140),
    content: String(payload?.content || '').trim(),
    primaryKeywords,
    secondaryKeywords,
    semanticKeywords,
    longTailKeywords,
    score: safeScore,
    scoreLabel: String(payload?.scoreLabel || '可发布').trim(),
    summary: truncateText(payload?.summary || payload?.metaDescription || '', 180),
  }
}

export async function generateArticleWithDeepSeek(payload) {
  const config = getDeepSeekConfig()
  const apiKey = ensureDeepSeekApiKey()
  const { systemPrompt, userPrompt } = buildGenerateArticlePrompt(payload)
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

    const error = new Error(message)
    error.status = response.status
    error.rawPreview = createRawPreview(responseText)
    throw error
  }

  let parsedResponse

  try {
    parsedResponse = JSON.parse(responseText)
  } catch {
    const error = new Error('Failed to parse DeepSeek API response as JSON.')
    error.status = 502
    error.rawPreview = createRawPreview(responseText)
    throw error
  }

  const messageContent = parsedResponse?.choices?.[0]?.message?.content
  const jsonString = extractJsonString(messageContent)

  try {
    const articlePayload = JSON.parse(jsonString)
    return normalizeGeneratedArticlePayload(articlePayload, payload)
  } catch {
    const error = new Error('Failed to parse article JSON returned by DeepSeek.')
    error.status = 502
    error.rawPreview = createRawPreview(messageContent)
    throw error
  }
}
