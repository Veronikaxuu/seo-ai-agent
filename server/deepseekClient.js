import dotenv from 'dotenv'

dotenv.config()

export function getDeepSeekConfig() {
  const provider = process.env.AI_PROVIDER || 'deepseek'
  const apiKey = process.env.DEEPSEEK_API_KEY ?? ''
  const baseUrl = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat'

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
