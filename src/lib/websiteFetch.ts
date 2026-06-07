export type FetchWebsitePayload = {
  url: string
}

export type FetchWebsiteResponse = {
  url: string
  title: string
  metaDescription: string
  textContent: string
  wordCount: number
  status: 'success'
}

const DEFAULT_AI_SERVER_BASE_URL = 'http://localhost:8787'

function getAiServerBaseUrl() {
  const configuredBaseUrl = import.meta.env.VITE_AI_SERVER_BASE_URL
  return typeof configuredBaseUrl === 'string' && configuredBaseUrl.trim()
    ? configuredBaseUrl.trim().replace(/\/+$/, '')
    : DEFAULT_AI_SERVER_BASE_URL
}

export async function fetchWebsiteContent(payload: FetchWebsitePayload): Promise<FetchWebsiteResponse> {
  const response = await fetch(`${getAiServerBaseUrl()}/api/fetch-website`, {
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
    throw new Error(message || '网页抓取服务暂时不可用，请确认本地服务已启动。')
  }

  return responseData as FetchWebsiteResponse
}
