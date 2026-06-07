import getSupabaseClient from './supabaseClient'
import { cleanGeneratedContent, cleanGeneratedParagraphs, cleanGeneratedText } from './contentFormatters'
import {
  getPublishSettings,
  getExportFormatLabel,
  getPublishMethodLabel,
  normalizeExportFormat,
  normalizePublishMethod,
  type ExportFormat,
  type PublishMethod,
} from './publishSettings'

type PublishQueueRow = {
  id: string
  generated_article_id: string | null
  title: string
  article_type: string
  publish_format: string | null
  publish_path: string
  publish_method: string | null
  queue_status: string
  queued_at: string
  published_at: string | null
  export_config_snapshot: Record<string, unknown> | null
  publish_payload: Record<string, unknown> | null
  note: string | null
  created_at: string
  updated_at: string
}

export type PublishQueuePayload = {
  generatedArticleId?: string | null
  articleId?: string | null
  title: string
  articleType: string
  publishFormat?: ExportFormat | null
  publishPath: string
  publishMethod?: PublishMethod | null
  queueStatus?: string
  exportConfigSnapshot?: Record<string, unknown>
  publishPayload?: Record<string, unknown>
  note?: string | null
}

export type UpdatePublishQueuePayload = {
  publishFormat?: ExportFormat | null
  publishPath?: string
  publishMethod?: PublishMethod | null
  queueStatus?: string
  publishedAt?: string | null
  exportConfigSnapshot?: Record<string, unknown>
  publishPayload?: Record<string, unknown>
  note?: string | null
}

export type PublishQueueItem = {
  id: string
  generatedArticleId: string | null
  title: string
  articleType: string
  publishFormat: ExportFormat
  publishFormatLabel: string
  publishPath: string
  publishMethod: PublishMethod
  publishMethodLabel: string
  queueStatus: string
  queuedAt: string
  publishedAt: string | null
  createdAt: string
  note: string
  titleTag: string
  metaDescription: string
  summary: string
  keywords: string[]
  previewBody: string[]
  fullText: string
}

export type FormattedPublishContent = {
  format: ExportFormat
  formatLabel: string
  content: string
  extension: 'md' | 'html' | 'txt'
  mimeType: string
}

export type AddToPublishQueueResult = {
  item: PublishQueueItem
  wasCreated: boolean
}

function formatDateTime(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return '--'
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day} ${hours}:${minutes}`
}

function normalizeTextList(values: string[] | undefined): string[] {
  if (!values) {
    return []
  }

  return values.map((value) => value.trim()).filter(Boolean)
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function stripMarkdownSyntax(value: string): string {
  return value
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
}

function getPublishBodyText(record: PublishQueueItem): string {
  const cleanedFullText = cleanGeneratedContent(record.fullText)
  if (cleanedFullText) {
    return cleanedFullText
  }

  if (record.previewBody.length) {
    return cleanGeneratedContent(record.previewBody.join('\n\n').trim())
  }

  return ''
}

function getPublishSummary(record: PublishQueueItem): string {
  const cleanedSummary = cleanGeneratedText(record.summary)
  if (cleanedSummary) {
    return cleanedSummary
  }

  const bodyText = getPublishBodyText(record).replace(/\s+/g, ' ').trim()

  if (!bodyText) {
    return '暂无摘要'
  }

  return bodyText.length > 120 ? `${bodyText.slice(0, 120)}...` : bodyText
}

function getPayloadValue<T>(payload: Record<string, unknown> | null | undefined, key: string, fallback: T): T {
  const value = payload?.[key]
  return (value as T | undefined) ?? fallback
}

function mapPublishQueueRow(row: PublishQueueRow): PublishQueueItem {
  const publishPayload = row.publish_payload ?? {}
  const publishFormat = normalizeExportFormat(row.publish_format ?? getPublishSettings().defaultExportFormat)
  const publishMethod = normalizePublishMethod(row.publish_method, Boolean(row.publish_format))
  const previewBody = normalizeTextList(getPayloadValue<string[]>(publishPayload, 'previewBody', []))
  const fallbackFullText =
    previewBody.length > 0
      ? [row.title, ...previewBody].join('\n\n')
      : getPayloadValue<string>(publishPayload, 'summary', '')

  return {
    id: row.id,
    generatedArticleId: row.generated_article_id,
    title: row.title,
    articleType: row.article_type,
    publishFormat,
    publishFormatLabel: getExportFormatLabel(publishFormat),
    publishPath: row.publish_path,
    publishMethod,
    publishMethodLabel: getPublishMethodLabel(publishMethod),
    queueStatus: row.queue_status,
    queuedAt: formatDateTime(row.queued_at || row.created_at),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    note: row.note ?? '',
    titleTag: getPayloadValue<string>(publishPayload, 'titleTag', row.title),
    metaDescription: cleanGeneratedText(getPayloadValue<string>(publishPayload, 'metaDescription', '')),
    summary: cleanGeneratedText(getPayloadValue<string>(publishPayload, 'summary', '')),
    keywords: normalizeTextList(getPayloadValue<string[]>(publishPayload, 'keywords', [])),
    previewBody: cleanGeneratedParagraphs(previewBody),
    fullText: cleanGeneratedContent(
      getPayloadValue<string>(publishPayload, 'content', getPayloadValue<string>(publishPayload, 'fullText', fallbackFullText)),
    ),
  }
}

export async function getPublishQueue(): Promise<PublishQueueItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('publish_queue')
    .select('*')
    .order('queued_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as PublishQueueRow[]).map(mapPublishQueueRow)
}

async function findPublishQueueItemsByGeneratedArticleId(generatedArticleId: string): Promise<PublishQueueItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('publish_queue')
    .select('*')
    .eq('generated_article_id', generatedArticleId)
    .order('queued_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return ((data as PublishQueueRow[] | null) ?? []).map(mapPublishQueueRow)
}

export async function createPublishQueueItem(payload: PublishQueuePayload): Promise<PublishQueueItem> {
  const supabase = getSupabaseClient()
  const insertPayload = {
    generated_article_id: payload.generatedArticleId ?? payload.articleId ?? null,
    title: payload.title,
    article_type: payload.articleType,
    publish_format: normalizeExportFormat(payload.publishFormat),
    publish_path: payload.publishPath,
    publish_method: normalizePublishMethod(payload.publishMethod, Boolean(payload.publishFormat)),
    queue_status: payload.queueStatus ?? 'prepared',
    export_config_snapshot: payload.exportConfigSnapshot ?? {},
    publish_payload: payload.publishPayload ?? {},
    note: payload.note ?? null,
  }

  const { data, error } = await supabase.from('publish_queue').insert(insertPayload).select('*').single()

  if (error) {
    throw new Error(error.message)
  }

  return mapPublishQueueRow(data as PublishQueueRow)
}

export async function addToPublishQueue(payload: PublishQueuePayload): Promise<AddToPublishQueueResult> {
  const articleId = payload.generatedArticleId ?? payload.articleId ?? null
  const normalizedPublishMethod = normalizePublishMethod(payload.publishMethod, Boolean(payload.publishFormat))
  const normalizedPublishFormat = normalizeExportFormat(payload.publishFormat)
  const normalizedPublishPath = payload.publishPath.trim()

  if (articleId) {
    const existingItems = await findPublishQueueItemsByGeneratedArticleId(articleId)
    const existingItem = existingItems.find((item) => {
      return (
        item.publishMethod === normalizedPublishMethod &&
        item.publishFormat === normalizedPublishFormat &&
        item.publishPath.trim() === normalizedPublishPath
      )
    })

    if (existingItem) {
      return {
        item: existingItem,
        wasCreated: false,
      }
    }
  }

  const item = await createPublishQueueItem(payload)

  return {
    item,
    wasCreated: true,
  }
}

export async function deletePublishQueueItem(id: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('publish_queue').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

export async function updatePublishQueueItem(id: string, payload: UpdatePublishQueuePayload): Promise<PublishQueueItem> {
  const supabase = getSupabaseClient()
  const updatePayload = {
    publish_format: payload.publishFormat ? normalizeExportFormat(payload.publishFormat) : undefined,
    publish_path: payload.publishPath,
    publish_method: payload.publishMethod ? normalizePublishMethod(payload.publishMethod, Boolean(payload.publishFormat)) : undefined,
    queue_status: payload.queueStatus,
    published_at: payload.publishedAt,
    export_config_snapshot: payload.exportConfigSnapshot,
    publish_payload: payload.publishPayload,
    note: payload.note,
  }

  const { data, error } = await supabase.from('publish_queue').update(updatePayload).eq('id', id).select('*').single()

  if (error) {
    throw new Error(error.message)
  }

  return mapPublishQueueRow(data as PublishQueueRow)
}

export async function updatePublishQueueStatus(
  id: string,
  queueStatus: string,
  publishedAt?: string | null,
): Promise<PublishQueueItem> {
  return updatePublishQueueItem(id, {
    queueStatus,
    publishedAt: publishedAt ?? null,
  })
}

export function formatPublishContent(record: PublishQueueItem): FormattedPublishContent {
  const body = getPublishBodyText(record) || '暂无正文'
  const summary = getPublishSummary(record)
  const metaDescription = cleanGeneratedText(record.metaDescription) || '暂无 Meta Description'
  const format = normalizeExportFormat(record.publishFormat)
  const formatLabel = getExportFormatLabel(format)

  switch (format) {
    case 'html':
      return {
        format,
        formatLabel,
        content: `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(record.title)}</title>
    <meta name="description" content="${escapeHtml(metaDescription)}" />
  </head>
  <body>
    <article>
      <h1>${escapeHtml(record.title)}</h1>
      <p><strong>Meta Description：</strong>${escapeHtml(metaDescription)}</p>
      <section>
        <h2>摘要</h2>
        <p>${escapeHtml(summary)}</p>
      </section>
      <section>
        <h2>正文</h2>
        <p>${escapeHtml(body).replace(/\n\n/g, '</p>\n        <p>').replace(/\n/g, '<br />')}</p>
      </section>
    </article>
  </body>
</html>`,
        extension: 'html',
        mimeType: 'text/html;charset=utf-8',
      }
    case 'plain_text':
      return {
        format,
        formatLabel,
        content: `标题：${record.title}
Meta Description：${metaDescription}

摘要：
${stripMarkdownSyntax(summary)}

正文：
${stripMarkdownSyntax(body)}
`,
        extension: 'txt',
        mimeType: 'text/plain;charset=utf-8',
      }
    case 'markdown':
    default:
      return {
        format,
        formatLabel,
        content: `# ${record.title}

> 摘要：${summary}

Meta Description：${metaDescription}

${body}
`,
        extension: 'md',
        mimeType: 'text/markdown;charset=utf-8',
      }
  }
}
