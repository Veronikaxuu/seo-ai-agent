import type { DataSourceContentItem } from './dataSources'

export type GenerateArticlePayload = {
  articleTopic: string
  articleType: string
  targetAudience: string
  contentBrief: string
  painPoints: string
  sellingPoints: string
  primaryKeywords: string[]
  secondaryKeywords: string[]
  semanticKeywords: string[]
  longTailKeywords: string[]
  selectedSources: DataSourceContentItem[]
  articleLength: string
  tone: string
  structureOptions: {
    includeIntro: boolean
    includeToc: boolean
    includeConclusion: boolean
    includeCta: boolean
  }
  useMock?: boolean
}

export type GenerateArticleResponse = {
  title: string
  seoTitle: string
  metaDescription: string
  content: string
  primaryKeywords: string[]
  secondaryKeywords: string[]
  semanticKeywords: string[]
  longTailKeywords: string[]
  score: number
  scoreLabel: string
  summary: string
}

function getAiServerBaseUrl() {
  const configuredUrl = import.meta.env.VITE_AI_SERVER_BASE_URL

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '')
  }

  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:8787`
  }

  return 'http://localhost:8787'
}

export async function generateArticle(payload: GenerateArticlePayload): Promise<GenerateArticleResponse> {
  const response = await fetch(`${getAiServerBaseUrl()}/api/generate-article`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const responseData = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      (responseData && typeof responseData.message === 'string' && responseData.message) ||
      `生成文章失败，状态码 ${response.status}`

    throw new Error(message)
  }

  return responseData as GenerateArticleResponse
}
