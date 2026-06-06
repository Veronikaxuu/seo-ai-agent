import type { ArticlePreviewData } from '../data/mockData'
import type { RewriteResult } from '../data/mockData'
import type { GenerateArticleResponse } from './aiGeneration'
import type { ArticleDraftDetail, ArticleTaskTemplateDetail, GeneratedArticleListItem } from './articleGeneration'

export const ARTICLE_GENERATOR_WORKSPACE_STORAGE_KEY = 'seo_ai_article_generator_workspace'
export const EDITING_DRAFT_STORAGE_KEY = 'seo_ai_editing_draft'
export const EDITING_TEMPLATE_STORAGE_KEY = 'seo_ai_editing_template'
export const REWRITE_FROM_GENERATED_ARTICLE_STORAGE_KEY = 'seo_ai_rewrite_from_generated_article'
export const REWRITE_WORKSPACE_STORAGE_KEY = 'seo_ai_rewrite_workspace'

export type GeneratorWorkspaceState = {
  form: Record<string, unknown>
  articlePreview: ArticlePreviewData
  templateName: string
  selectedFiles: string[]
  painPointsExpanded: boolean
  sellingPointsExpanded: boolean
  generatedResult: GenerateArticleResponse | null
  lastSavedTemplateId: string | null
  lastSavedDraftId: string | null
  generatedAt: string | null
}

type EditingDraftPayload = {
  type: 'draft'
  route: 'article-generator' | 'rewrite-center'
  from?: 'task_center'
  draft: ArticleDraftDetail
  recovery?: {
    id: string
    title: string
    content: string
    article_type: string | null
    seo_title: string
    meta_description: string
    primary_keywords: string[]
    secondary_keywords: string[]
    semantic_keywords: string[]
    long_tail_keywords: string[]
    mode: 'optimize' | 'repurpose' | null
    from: 'task_center'
  }
}

type EditingTemplatePayload = {
  type: 'template'
  route: 'article-generator'
  template: ArticleTaskTemplateDetail
}

export type RewriteFromGeneratedArticlePayload = {
  title: string
  content: string
  article_type: string
  seo_title: string
  meta_description: string
  primary_keywords: string[]
  secondary_keywords: string[]
  semantic_keywords: string[]
  long_tail_keywords: string[]
  rank_score: number
  source_ids: string[]
  from: 'article_generator'
  savedAt: string
}

export type RewriteWorkspaceState = {
  activeTab: 'optimize' | 'repurpose'
  optimizeForm: Record<string, unknown>
  repurposeForm: Record<string, unknown>
  selectedOptimizeArticle: GeneratedArticleListItem | null
  selectedRepurposeArticle: GeneratedArticleListItem | null
  result: RewriteResult | null
}

function safeParseJson<T>(rawValue: string | null): T | null {
  if (!rawValue) {
    return null
  }

  try {
    return JSON.parse(rawValue) as T
  } catch {
    return null
  }
}

function setStorageItem(key: string, value: unknown) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(key, JSON.stringify(value))
}

function getStorageItem<T>(key: string): T | null {
  if (typeof window === 'undefined') {
    return null
  }

  return safeParseJson<T>(window.localStorage.getItem(key))
}

export function saveArticleGeneratorWorkspace(value: GeneratorWorkspaceState) {
  setStorageItem(ARTICLE_GENERATOR_WORKSPACE_STORAGE_KEY, value)
}

export function getArticleGeneratorWorkspace(): GeneratorWorkspaceState | null {
  return getStorageItem<GeneratorWorkspaceState>(ARTICLE_GENERATOR_WORKSPACE_STORAGE_KEY)
}

export function clearArticleGeneratorWorkspace() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(ARTICLE_GENERATOR_WORKSPACE_STORAGE_KEY)
}

export function saveEditingDraft(value: EditingDraftPayload) {
  setStorageItem(EDITING_DRAFT_STORAGE_KEY, value)
}

export function getEditingDraft(): EditingDraftPayload | null {
  return getStorageItem<EditingDraftPayload>(EDITING_DRAFT_STORAGE_KEY)
}

export function clearEditingDraft() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(EDITING_DRAFT_STORAGE_KEY)
}

export function saveEditingTemplate(value: EditingTemplatePayload) {
  setStorageItem(EDITING_TEMPLATE_STORAGE_KEY, value)
}

export function getEditingTemplate(): EditingTemplatePayload | null {
  return getStorageItem<EditingTemplatePayload>(EDITING_TEMPLATE_STORAGE_KEY)
}

export function clearEditingTemplate() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(EDITING_TEMPLATE_STORAGE_KEY)
}

export function saveRewriteFromGeneratedArticle(value: RewriteFromGeneratedArticlePayload) {
  setStorageItem(REWRITE_FROM_GENERATED_ARTICLE_STORAGE_KEY, value)
}

export function getRewriteFromGeneratedArticle(): RewriteFromGeneratedArticlePayload | null {
  return getStorageItem<RewriteFromGeneratedArticlePayload>(REWRITE_FROM_GENERATED_ARTICLE_STORAGE_KEY)
}

export function clearRewriteFromGeneratedArticle() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(REWRITE_FROM_GENERATED_ARTICLE_STORAGE_KEY)
}

export function saveRewriteWorkspace(value: RewriteWorkspaceState) {
  setStorageItem(REWRITE_WORKSPACE_STORAGE_KEY, value)
}

export function getRewriteWorkspace(): RewriteWorkspaceState | null {
  return getStorageItem<RewriteWorkspaceState>(REWRITE_WORKSPACE_STORAGE_KEY)
}

export function clearRewriteWorkspace() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(REWRITE_WORKSPACE_STORAGE_KEY)
}

export function clearArticleGeneratorRecoveryState() {
  clearArticleGeneratorWorkspace()
  clearEditingDraft()
  clearEditingTemplate()
}

export function clearRewriteCenterRecoveryState() {
  clearRewriteWorkspace()
  clearEditingDraft()
  clearRewriteFromGeneratedArticle()
}
