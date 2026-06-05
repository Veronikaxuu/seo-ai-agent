// @ts-nocheck
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import {
  generateArticleWithDeepSeek,
  getDeepSeekConfig,
  getMockArticleResponse,
} from './deepseekClient.js'

dotenv.config()

const app = express()
const port = Number(process.env.AI_SERVER_PORT || process.env.PORT || 8787)

app.use(cors())
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    message: 'AI server is running',
  })
})

app.get('/api/ai-config-check', (_request, response) => {
  const aiConfig = getDeepSeekConfig()

  response.json({
    provider: aiConfig.provider,
    hasApiKey: aiConfig.hasApiKey,
    baseUrl: aiConfig.baseUrl,
    model: aiConfig.model,
  })
})

app.post('/api/generate-article', async (request, response) => {
  const aiConfig = getDeepSeekConfig()
  const shouldUseMock = request.body?.useMock === true

  if (shouldUseMock) {
    response.json(getMockArticleResponse())
    return
  }

  if (!aiConfig.hasApiKey) {
    response.status(500).json({
      status: 500,
      message: 'Missing DEEPSEEK_API_KEY environment variable.',
    })
    return
  }

  try {
    const article = await generateArticleWithDeepSeek(request.body)

    response.json(article)
  } catch (error) {
    response.status(error.status || 500).json({
      status: error.status || 500,
      message: error.message || 'Failed to generate article from DeepSeek.',
      rawPreview: error.rawPreview || undefined,
    })
  }
})

app.listen(port, () => {
  console.log(`AI server listening on http://localhost:${port}`)
})
