import { API_BASE_URL } from './apiConfig'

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

export async function fetchWebsiteContent(payload: FetchWebsitePayload): Promise<FetchWebsiteResponse> {
  const response = await fetch(`${API_BASE_URL}/api/fetch-website`, {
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
