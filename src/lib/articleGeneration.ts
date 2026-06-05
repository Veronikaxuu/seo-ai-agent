import getSupabaseClient from './supabaseClient'

type ArticleTaskTemplateRow = {
  id: string
  template_name: string
  article_type: string | null
  purpose: string | null
  channel: string | null
  selected_source_categories: string[] | null
  selected_source_ids: string[] | null
  form_snapshot: Record<string, unknown> | null
  notes: string | null
  updated_at: string
  created_at: string
}

type ArticleDraftRow = {
  id: string
  title: string
  article_type: string | null
  draft_type: string
  title_tag: string | null
  meta_description: string | null
  summary: string | null
  preview_body: string[] | null
  full_text: string | null
  seo_summary: string | null
  settings_snapshot: Record<string, unknown> | null
  content_snapshot: Record<string, unknown> | null
  updated_at: string
  created_at: string
}

type GeneratedArticleRow = {
  id: string
  title: string
  article_type: string
  keywords: string[] | null
  title_tag: string | null
  meta_description: string | null
  summary: string | null
  preview_body: string[] | null
  full_text: string | null
  source_article_id: string | null
  content_snapshot: Record<string, unknown> | null
  updated_at: string
  created_at: string
}

export type TaskCenterListItem = {
  id: string
  name: string
  taskType: '文章草稿' | '模板草稿'
  articleType: string | null
  savedAt: string
  sourceTable: 'article_task_templates' | 'article_drafts'
}

export type GeneratedArticleListItem = {
  id: string
  title: string
  articleType: string
  keywords: string[]
  savedAt: string
  titleTag: string
  metaDescription: string
  summary: string
  previewBody: string[]
  fullText: string
  sourceArticleId: string | null
}

export type ArticleTaskTemplateDetail = {
  id: string
  templateName: string
  articleType: string | null
  purpose: string | null
  channel: string | null
  selectedSourceCategories: string[]
  selectedSourceIds: string[]
  formSnapshot: Record<string, unknown>
  notes: string | null
  savedAt: string
}

export type ArticleDraftDetail = {
  id: string
  title: string
  articleType: string | null
  draftType: string
  titleTag: string
  metaDescription: string
  summary: string
  previewBody: string[]
  fullText: string
  seoSummary: string
  settingsSnapshot: Record<string, unknown>
  contentSnapshot: Record<string, unknown>
  savedAt: string
}

export type ArticleTaskTemplatePayload = {
  templateName: string
  articleType: string
  purpose: string
  channel: string
  selectedSourceCategories: string[]
  selectedSourceIds?: string[]
  formSnapshot: Record<string, unknown>
  notes?: string | null
}

export type ArticleDraftPayload = {
  title: string
  articleType: string
  draftType?: string
  taskTemplateId?: string | null
  sourceGeneratedArticleId?: string | null
  titleTag?: string | null
  metaDescription?: string | null
  summary?: string | null
  previewBody: string[]
  fullText?: string | null
  seoScore?: number | null
  seoState?: string | null
  seoSummary?: string | null
  settingsSnapshot: Record<string, unknown>
  contentSnapshot: Record<string, unknown>
}

export type GeneratedArticlePayload = {
  title: string
  articleType: string
  sourceModule?: string
  keywords: string[]
  titleTag?: string | null
  metaDescription?: string | null
  summary?: string | null
  previewBody: string[]
  bodySections: Array<Record<string, unknown>>
  fullText?: string | null
  seoScore?: number | null
  seoState?: string | null
  seoSummary?: string | null
  sourceDraftId?: string | null
  sourceArticleId?: string | null
  contentSnapshot: Record<string, unknown>
}

function normalizeUuidList(ids: string[] | undefined): string[] {
  if (!ids) {
    return []
  }

  return ids.map((id) => id.trim()).filter(Boolean)
}

function normalizeTextList(values: string[] | undefined): string[] {
  if (!values) {
    return []
  }

  return values.map((value) => value.trim()).filter(Boolean)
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

function getSortTimestamp(dateString: string): number {
  const timestamp = new Date(dateString.replace(' ', 'T')).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function mapTemplateRowToTaskItem(row: ArticleTaskTemplateRow): TaskCenterListItem {
  return {
    id: row.id,
    name: row.template_name,
    taskType: '模板草稿',
    articleType: row.article_type,
    savedAt: formatDateTime(row.updated_at || row.created_at),
    sourceTable: 'article_task_templates',
  }
}

function mapDraftRowToTaskItem(row: ArticleDraftRow): TaskCenterListItem {
  return {
    id: row.id,
    name: row.title,
    taskType: '文章草稿',
    articleType: row.article_type,
    savedAt: formatDateTime(row.updated_at || row.created_at),
    sourceTable: 'article_drafts',
  }
}

function mapGeneratedArticleRow(row: GeneratedArticleRow): GeneratedArticleListItem {
  const previewBody = row.preview_body ?? []
  const fallbackFullText =
    previewBody.length > 0
      ? [row.title, ...previewBody].join('\n\n')
      : row.summary ?? ''

  return {
    id: row.id,
    title: row.title,
    articleType: row.article_type,
    keywords: row.keywords ?? [],
    savedAt: formatDateTime(row.updated_at || row.created_at),
    titleTag: row.title_tag ?? row.title,
    metaDescription: row.meta_description ?? '',
    summary: row.summary ?? '',
    previewBody,
    fullText: row.full_text ?? fallbackFullText,
    sourceArticleId: row.source_article_id ?? null,
  }
}

function mapTemplateRowToDetail(row: ArticleTaskTemplateRow): ArticleTaskTemplateDetail {
  return {
    id: row.id,
    templateName: row.template_name,
    articleType: row.article_type,
    purpose: row.purpose ?? null,
    channel: row.channel ?? null,
    selectedSourceCategories: row.selected_source_categories ?? [],
    selectedSourceIds: row.selected_source_ids ?? [],
    formSnapshot: row.form_snapshot ?? {},
    notes: row.notes ?? null,
    savedAt: formatDateTime(row.updated_at || row.created_at),
  }
}

function mapDraftRowToDetail(row: ArticleDraftRow): ArticleDraftDetail {
  const previewBody = row.preview_body ?? []

  return {
    id: row.id,
    title: row.title,
    articleType: row.article_type,
    draftType: row.draft_type,
    titleTag: row.title_tag ?? row.title,
    metaDescription: row.meta_description ?? '',
    summary: row.summary ?? '',
    previewBody,
    fullText: row.full_text ?? previewBody.join('\n\n'),
    seoSummary: row.seo_summary ?? row.summary ?? '',
    settingsSnapshot: row.settings_snapshot ?? {},
    contentSnapshot: row.content_snapshot ?? {},
    savedAt: formatDateTime(row.updated_at || row.created_at),
  }
}

export async function createArticleTaskTemplate(payload: ArticleTaskTemplatePayload): Promise<ArticleTaskTemplateRow> {
  const supabase = getSupabaseClient()

  const insertPayload = {
    task_type: 'template',
    template_name: payload.templateName,
    article_type: payload.articleType,
    purpose: payload.purpose,
    channel: payload.channel,
    selected_source_categories: normalizeTextList(payload.selectedSourceCategories),
    selected_source_ids: normalizeUuidList(payload.selectedSourceIds),
    form_snapshot: payload.formSnapshot,
    notes: payload.notes ?? null,
  }

  const { data, error } = await supabase.from('article_task_templates').insert(insertPayload).select('*').single()

  if (error) {
    throw new Error(error.message)
  }

  return data as ArticleTaskTemplateRow
}

export async function createArticleDraft(payload: ArticleDraftPayload): Promise<ArticleDraftRow> {
  const supabase = getSupabaseClient()

  const insertPayload = {
    task_type: 'article_draft',
    draft_type: payload.draftType ?? 'generator',
    title: payload.title,
    article_type: payload.articleType,
    status: 'draft',
    task_template_id: payload.taskTemplateId ?? null,
    source_generated_article_id: payload.sourceGeneratedArticleId ?? null,
    title_tag: payload.titleTag ?? null,
    meta_description: payload.metaDescription ?? null,
    summary: payload.summary ?? null,
    preview_body: normalizeTextList(payload.previewBody),
    full_text: payload.fullText ?? null,
    seo_score: payload.seoScore ?? null,
    seo_state: payload.seoState ?? null,
    seo_summary: payload.seoSummary ?? null,
    settings_snapshot: payload.settingsSnapshot,
    content_snapshot: payload.contentSnapshot,
  }

  const { data, error } = await supabase.from('article_drafts').insert(insertPayload).select('*').single()

  if (error) {
    throw new Error(error.message)
  }

  return data as ArticleDraftRow
}

export async function createGeneratedArticle(payload: GeneratedArticlePayload): Promise<GeneratedArticleRow> {
  const supabase = getSupabaseClient()

  const insertPayload = {
    source_module: payload.sourceModule ?? 'article-generator',
    title: payload.title,
    article_type: payload.articleType,
    keywords: normalizeTextList(payload.keywords),
    title_tag: payload.titleTag ?? null,
    meta_description: payload.metaDescription ?? null,
    summary: payload.summary ?? null,
    preview_body: normalizeTextList(payload.previewBody),
    body_sections: payload.bodySections,
    full_text: payload.fullText ?? null,
    seo_score: payload.seoScore ?? null,
    seo_state: payload.seoState ?? null,
    seo_summary: payload.seoSummary ?? null,
    status: '已正式保存',
    source_draft_id: payload.sourceDraftId ?? null,
    source_article_id: payload.sourceArticleId ?? null,
    publish_status: '未加入发布队列',
    content_snapshot: payload.contentSnapshot,
  }

  const { data, error } = await supabase.from('generated_articles').insert(insertPayload).select('*').single()

  if (error) {
    throw new Error(error.message)
  }

  return data as GeneratedArticleRow
}

export async function getArticleTaskTemplates(): Promise<TaskCenterListItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('article_task_templates')
    .select('id, template_name, article_type, purpose, channel, selected_source_categories, selected_source_ids, form_snapshot, notes, updated_at, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as ArticleTaskTemplateRow[]).map(mapTemplateRowToTaskItem)
}

export async function getArticleDrafts(): Promise<TaskCenterListItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('article_drafts')
    .select('id, title, article_type, draft_type, title_tag, meta_description, summary, preview_body, full_text, seo_summary, settings_snapshot, content_snapshot, updated_at, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as ArticleDraftRow[]).map(mapDraftRowToTaskItem)
}

export async function getArticleTaskTemplateDetail(id: string): Promise<ArticleTaskTemplateDetail> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('article_task_templates')
    .select('id, template_name, article_type, purpose, channel, selected_source_categories, selected_source_ids, form_snapshot, notes, updated_at, created_at')
    .eq('id', id)
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return mapTemplateRowToDetail(data as ArticleTaskTemplateRow)
}

export async function getArticleDraftDetail(id: string): Promise<ArticleDraftDetail> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('article_drafts')
    .select('id, title, article_type, draft_type, title_tag, meta_description, summary, preview_body, full_text, seo_summary, settings_snapshot, content_snapshot, updated_at, created_at')
    .eq('id', id)
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return mapDraftRowToDetail(data as ArticleDraftRow)
}

export async function getGeneratedArticles(): Promise<GeneratedArticleListItem[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('generated_articles')
    .select('id, title, article_type, keywords, title_tag, meta_description, summary, preview_body, full_text, source_article_id, content_snapshot, updated_at, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data as GeneratedArticleRow[]).map(mapGeneratedArticleRow)
}

export async function deleteArticleTaskTemplate(id: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('article_task_templates').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

export async function deleteArticleDraft(id: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('article_drafts').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

export async function deleteGeneratedArticle(id: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('generated_articles').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}

export function sortTaskCenterItems(items: TaskCenterListItem[]): TaskCenterListItem[] {
  return [...items].sort((left, right) => getSortTimestamp(right.savedAt) - getSortTimestamp(left.savedAt))
}
