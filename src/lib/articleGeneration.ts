import getSupabaseClient from './supabaseClient'

type ArticleTaskTemplateRow = {
  id: string
  template_name: string
  created_at: string
}

type ArticleDraftRow = {
  id: string
  title: string
  created_at: string
}

type GeneratedArticleRow = {
  id: string
  title: string
  created_at: string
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
    draft_type: 'generator',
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
    source_module: 'article-generator',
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
