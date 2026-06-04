import getSupabaseClient from './supabaseClient'

type PublishQueueRow = {
  id: string
  generated_article_id: string | null
  title: string
  article_type: string
  publish_format: string
  publish_path: string
  publish_method: string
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
  title: string
  articleType: string
  publishFormat: string
  publishPath: string
  publishMethod?: string
  queueStatus?: string
  exportConfigSnapshot?: Record<string, unknown>
  publishPayload?: Record<string, unknown>
  note?: string | null
}

export type UpdatePublishQueuePayload = {
  publishFormat?: string
  publishPath?: string
  publishMethod?: string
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
  publishFormat: string
  publishPath: string
  publishMethod: string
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

function getPayloadValue<T>(payload: Record<string, unknown> | null | undefined, key: string, fallback: T): T {
  const value = payload?.[key]
  return (value as T | undefined) ?? fallback
}

function mapPublishQueueRow(row: PublishQueueRow): PublishQueueItem {
  const publishPayload = row.publish_payload ?? {}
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
    publishFormat: row.publish_format,
    publishPath: row.publish_path,
    publishMethod: row.publish_method,
    queueStatus: row.queue_status,
    queuedAt: formatDateTime(row.queued_at || row.created_at),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    note: row.note ?? '',
    titleTag: getPayloadValue<string>(publishPayload, 'titleTag', row.title),
    metaDescription: getPayloadValue<string>(publishPayload, 'metaDescription', ''),
    summary: getPayloadValue<string>(publishPayload, 'summary', ''),
    keywords: normalizeTextList(getPayloadValue<string[]>(publishPayload, 'keywords', [])),
    previewBody,
    fullText: getPayloadValue<string>(publishPayload, 'fullText', fallbackFullText),
  }
}

export async function getPublishQueue(): Promise<PublishQueueItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('publish_queue')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as PublishQueueRow[]).map(mapPublishQueueRow)
}

export async function createPublishQueueItem(payload: PublishQueuePayload): Promise<PublishQueueItem> {
  const supabase = getSupabaseClient()
  const insertPayload = {
    generated_article_id: payload.generatedArticleId ?? null,
    title: payload.title,
    article_type: payload.articleType,
    publish_format: payload.publishFormat,
    publish_path: payload.publishPath,
    publish_method: payload.publishMethod ?? '复制发布内容',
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
    publish_format: payload.publishFormat,
    publish_path: payload.publishPath,
    publish_method: payload.publishMethod,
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
