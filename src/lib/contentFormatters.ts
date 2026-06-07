const PLACEHOLDER_LINE_PATTERN =
  /^(?:#{1,6}\s*)?(?:正文内容\s*\d+|正文预览|CTA|内容预览|结论|总结|行动号召|Call To Action|Conclusion)\s*$/i

export function cleanGeneratedContent(content: string): string {
  const rawContent = String(content ?? '').replace(/\r\n/g, '\n').trim()

  if (!rawContent) {
    return ''
  }

  return rawContent
    .split('\n')
    .filter((line) => !PLACEHOLDER_LINE_PATTERN.test(line.trim()))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function cleanGeneratedText(value: string): string {
  return cleanGeneratedContent(value)
}

export function cleanGeneratedParagraphs(paragraphs: string[]): string[] {
  if (!Array.isArray(paragraphs)) {
    return []
  }

  return cleanGeneratedContent(paragraphs.join('\n\n'))
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean)
}
