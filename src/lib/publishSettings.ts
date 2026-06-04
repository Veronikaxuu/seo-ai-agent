export type PublishMethod = 'manual_copy' | 'export_file' | 'mock_api'
export type ExportFormat = 'plain_text' | 'markdown' | 'html'

export type PublishSettings = {
  defaultPublishMethod: PublishMethod
  defaultExportFormat: ExportFormat
  defaultPublishPath: string
}

export const PUBLISH_SETTINGS_STORAGE_KEY = 'seo_ai_publish_settings'

export const publishMethodOptions = [
  {
    label: '手动复制',
    value: 'manual_copy',
    description: '适合运营人员手动复制内容到官网后台，作为 V1 主流程。',
  },
  {
    label: '导出文件',
    value: 'export_file',
    description: '用于导出 Markdown、HTML 或纯文本文件，不调用真实官网接口。',
  },
  {
    label: '模拟 API 对接',
    value: 'mock_api',
    description: '仅展示未来 API 发布方式，当前只做模拟发布，不发真实请求。',
  },
] as const

export const exportFormatOptions = [
  { label: '纯文本', value: 'plain_text' },
  { label: 'Markdown', value: 'markdown' },
  { label: 'HTML', value: 'html' },
] as const

const DEFAULT_PUBLISH_SETTINGS: PublishSettings = {
  defaultPublishMethod: 'manual_copy',
  defaultExportFormat: 'markdown',
  defaultPublishPath: '/blog/seo-articles',
}

export function normalizePublishMethod(value?: string | null, hasPublishFormat = false): PublishMethod {
  if (!value) {
    return hasPublishFormat ? 'export_file' : 'manual_copy'
  }

  switch (value) {
    case 'manual_copy':
    case '手动复制':
    case '手动复制发布':
    case '复制发布内容':
      return 'manual_copy'
    case 'export_file':
    case '导出文件':
    case '导出 Markdown':
    case '导出 HTML':
    case '加入发布准备':
      return 'export_file'
    case 'mock_api':
    case '模拟 API 对接':
    case '模拟官网 API 对接':
      return 'mock_api'
    default:
      return hasPublishFormat ? 'export_file' : 'manual_copy'
  }
}

export function normalizeExportFormat(value?: string | null): ExportFormat {
  switch (value) {
    case 'plain_text':
    case '纯文本':
      return 'plain_text'
    case 'html':
    case 'HTML':
      return 'html'
    case 'markdown':
    case 'Markdown':
      return 'markdown'
    default:
      return 'markdown'
  }
}

export function getPublishMethodLabel(method: PublishMethod): string {
  switch (method) {
    case 'manual_copy':
      return '手动复制'
    case 'export_file':
      return '导出文件'
    case 'mock_api':
      return '模拟 API 对接'
  }
}

export function getExportFormatLabel(format: ExportFormat): string {
  switch (format) {
    case 'plain_text':
      return '纯文本'
    case 'markdown':
      return 'Markdown'
    case 'html':
      return 'HTML'
  }
}

export function getPublishSettings(): PublishSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_PUBLISH_SETTINGS
  }

  try {
    const rawValue = window.localStorage.getItem(PUBLISH_SETTINGS_STORAGE_KEY)
    if (!rawValue) {
      return DEFAULT_PUBLISH_SETTINGS
    }

    const parsed = JSON.parse(rawValue) as Partial<PublishSettings>

    return {
      defaultPublishMethod: normalizePublishMethod(parsed.defaultPublishMethod),
      defaultExportFormat: normalizeExportFormat(parsed.defaultExportFormat),
      defaultPublishPath:
        typeof parsed.defaultPublishPath === 'string' && parsed.defaultPublishPath.trim()
          ? parsed.defaultPublishPath.trim()
          : DEFAULT_PUBLISH_SETTINGS.defaultPublishPath,
    }
  } catch {
    return DEFAULT_PUBLISH_SETTINGS
  }
}

export function savePublishSettings(settings: PublishSettings): void {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(
    PUBLISH_SETTINGS_STORAGE_KEY,
    JSON.stringify({
      defaultPublishMethod: settings.defaultPublishMethod,
      defaultExportFormat: settings.defaultExportFormat,
      defaultPublishPath: settings.defaultPublishPath,
    }),
  )
}

export function buildArticleSlug(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

  return slug || 'article'
}

export function buildRecommendedPublishPath(basePath: string, title: string): string {
  const normalizedBasePath = basePath.trim().replace(/\/+$/, '') || DEFAULT_PUBLISH_SETTINGS.defaultPublishPath
  return `${normalizedBasePath}/${buildArticleSlug(title)}`
}
