// @ts-nocheck
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { getDeepSeekConfig } from './deepseekClient.js'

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

app.post('/api/generate-article', (request, response) => {
  const aiConfig = getDeepSeekConfig()

  response.json({
    title: 'AI生成文章测试标题',
    seoTitle: 'AI生成文章测试标题',
    metaDescription: '这是一段 AI 生成的 Meta Description 测试内容。',
    content: '这是一段来自本地 AI 服务的 mock 文章内容。',
    primaryKeywords: ['测试关键词'],
    secondaryKeywords: ['SEO内容'],
    longTailKeywords: ['如何生成SEO文章'],
    semanticKeywords: ['内容生成', '官网SEO'],
    score: 86,
    providerReady: aiConfig.hasApiKey,
    requestEcho: {
      hasBody: Boolean(request.body && Object.keys(request.body).length > 0),
    },
  })
})

app.listen(port, () => {
  console.log(`AI server listening on http://localhost:${port}`)
})
