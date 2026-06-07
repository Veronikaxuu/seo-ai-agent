export type AnalyzeSourcePayload = {
  sourceType: 'article' | 'file' | 'website'
  sourceName: string
  sourceUrl: string
  title: string
  rawContent: string
  userKeywords: string[]
  sourceCategory: string
}

export type AnalyzeSourceResponse = {
  sourceCategory: string
  summary: string
  coreInsights: string[]
  keywords: string[]
  reusableTopics: string[]
  valueTags: string[]
  suggestedArticleTypes: string[]
  confidence: number
}

const DEFAULT_AI_SERVER_BASE_URL = 'http://localhost:8787'

function getAiServerBaseUrl() {
  const configuredBaseUrl = import.meta.env.VITE_AI_SERVER_BASE_URL
  return typeof configuredBaseUrl === 'string' && configuredBaseUrl.trim()
    ? configuredBaseUrl.trim().replace(/\/+$/, '')
    : DEFAULT_AI_SERVER_BASE_URL
}

export async function analyzeSource(payload: AnalyzeSourcePayload): Promise<AnalyzeSourceResponse> {
  const response = await fetch(`${getAiServerBaseUrl()}/api/analyze-source`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  let responseData: Record<string, unknown> | null = null

  try {
    responseData = (await response.json()) as Record<string, unknown>
  } catch {
    responseData = null
  }

  if (!response.ok) {
    const message = typeof responseData?.message === 'string' ? responseData.message : ''

    if (message.includes('Insufficient Balance') || message.includes('402')) {
      throw new Error('AI 服务余额不足，请检查 DeepSeek 账户额度。')
    }

    throw new Error(message || 'AI 解析服务暂时不可用，请确认本地服务已启动。')
  }

  return responseData as AnalyzeSourceResponse
}
