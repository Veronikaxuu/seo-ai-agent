import getSupabaseClient from './supabaseClient'

export type DataSourceBadgeTone = 'green' | 'purple' | 'yellow' | 'gray' | 'pink'
export type DataSourceType = 'website' | 'file' | 'article'

type DataSourceRow = {
  id: string
  name: string
  source_type: string
  source_category: string
  source_subtype: string | null
  extraction_mode: string | null
  status: string
  status_tone: string | null
  source_url: string | null
  file_name: string | null
  mime_type: string | null
  article_title: string | null
  raw_content: string | null
  keywords: string[] | null
  parsed_summary: string | null
  parsed_result: Record<string, unknown> | null
  extra_metadata: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export type DataSourceContentItem = {
  id: string
  name: string
  source_type: string
  source_category: string
  raw_content: string
  parsed_summary: string
  keywords: string[]
}

export type DataSourceListItem = {
  id: string
  name: string
  type: '官网' | '文件' | '文章'
  keywords: string
  status: string
  statusTone: DataSourceBadgeTone
  updatedAt: string
  summary: string
}

export type CreateDataSourcePayload = {
  name: string
  sourceType: DataSourceType
  sourceCategory: string
  sourceSubtype?: string | null
  extractionMode?: string | null
  sourceUrl?: string | null
  fileName?: string | null
  mimeType?: string | null
  articleTitle?: string | null
  rawContent?: string | null
  keywords?: string[]
  parsedSummary?: string | null
  parsedResult?: Record<string, unknown>
  extraMetadata?: Record<string, unknown>
  status?: string
  statusTone?: DataSourceBadgeTone
}

function mapSourceTypeLabel(sourceType: string): DataSourceListItem['type'] {
  if (sourceType === 'website') {
    return '官网'
  }

  if (sourceType === 'file') {
    return '文件'
  }

  return '文章'
}

function normalizeStatusTone(statusTone: string | null, status: string): DataSourceBadgeTone {
  if (statusTone === 'green' || statusTone === 'purple' || statusTone === 'yellow' || statusTone === 'gray' || statusTone === 'pink') {
    return statusTone
  }

  if (status.includes('解析')) {
    return status === '解析中' ? 'yellow' : 'green'
  }

  if (status.includes('失败')) {
    return 'pink'
  }

  return 'gray'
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

function normalizeKeywords(keywords: string[] | null | undefined): string[] {
  if (!keywords) {
    return []
  }

  return keywords.map((keyword) => keyword.trim()).filter(Boolean)
}

function mapRowToListItem(row: DataSourceRow): DataSourceListItem {
  const keywords = normalizeKeywords(row.keywords)

  return {
    id: row.id,
    name: row.name,
    type: mapSourceTypeLabel(row.source_type),
    keywords: keywords.length > 0 ? keywords.join('、') : '暂无关键词',
    status: row.status,
    statusTone: normalizeStatusTone(row.status_tone, row.status),
    updatedAt: formatDateTime(row.updated_at),
    summary: row.parsed_summary ?? '',
  }
}

function mapRowToContentItem(row: DataSourceRow): DataSourceContentItem {
  return {
    id: row.id,
    name: row.name,
    source_type: row.source_type,
    source_category: row.source_category,
    raw_content: row.raw_content ?? '',
    parsed_summary: row.parsed_summary ?? '',
    keywords: normalizeKeywords(row.keywords),
  }
}

export async function getDataSources(): Promise<DataSourceListItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('data_sources')
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as DataSourceRow[]).map(mapRowToListItem)
}

export async function getDataSourceContents(): Promise<DataSourceContentItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('data_sources')
    .select('id, name, source_type, source_category, raw_content, parsed_summary, keywords')
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as DataSourceRow[]).map(mapRowToContentItem)
}

export async function createDataSource(payload: CreateDataSourcePayload): Promise<DataSourceListItem> {
  const supabase = getSupabaseClient()
  const insertPayload = {
    name: payload.name,
    source_type: payload.sourceType,
    source_category: payload.sourceCategory,
    source_subtype: payload.sourceSubtype ?? null,
    extraction_mode: payload.extractionMode ?? null,
    status: payload.status ?? '已解析',
    status_tone: payload.statusTone ?? 'green',
    source_url: payload.sourceUrl ?? null,
    file_name: payload.fileName ?? null,
    mime_type: payload.mimeType ?? null,
    article_title: payload.articleTitle ?? null,
    raw_content: payload.rawContent ?? null,
    keywords: normalizeKeywords(payload.keywords),
    parsed_summary: payload.parsedSummary ?? null,
    parsed_result: payload.parsedResult ?? {},
    extra_metadata: payload.extraMetadata ?? {},
  }

  const { data, error } = await supabase.from('data_sources').insert(insertPayload).select('*').single()

  if (error) {
    throw new Error(error.message)
  }

  return mapRowToListItem(data as DataSourceRow)
}

export async function deleteDataSource(id: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('data_sources').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}
