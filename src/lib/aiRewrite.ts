import { API_BASE_URL } from './apiConfig'

export type RewriteArticlePayload = {
  mode: 'optimize' | 'repurpose'
  sourceTitle: string
  sourceContent: string
  articleType: string
  rewriteRequirement: string
  optimizationGoals?: string[]
  rewriteStrength?: string
  tone?: string
  targetChannel?: string
  outputFormat?: string
  outputLength?: string
  primaryKeywords?: string[]
  secondaryKeywords?: string[]
  useMock?: boolean
}

export type RewriteArticleResponse = {
  title: string
  summary: string
  content: string
  optimizationNotes: string[]
  channelSuggestions: string[]
  primaryKeywords: string[]
  secondaryKeywords: string[]
  score: number
  scoreLabel: string
}

export async function rewriteArticle(payload: RewriteArticlePayload): Promise<RewriteArticleResponse> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/api/rewrite-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error('AI 改写服务暂时不可用，请确认本地服务已启动。')
  }

  const responseData = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      (responseData && typeof responseData.message === 'string' && responseData.message) ||
      `改写文章失败，状态码 ${response.status}`

    throw new Error(message)
  }

  return responseData as RewriteArticleResponse
}
