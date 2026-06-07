import { load } from 'cheerio'

const FETCH_TIMEOUT_MS = 10_000
const MAX_TEXT_CONTENT_LENGTH = 12_000
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36 SEOAIAgent/1.0'

function createFetchWebsiteError(message, status = 500) {
  const error = new Error(message)
  error.status = status
  return error
}

function normalizeWhitespace(value) {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function truncateText(value, maxLength) {
  const text = normalizeWhitespace(value)

  if (text.length <= maxLength) {
    return text
  }

  return text.slice(0, maxLength).trim()
}

function getFirstNonEmpty(values) {
  for (const value of values) {
    const text = normalizeWhitespace(value)
    if (text) {
      return text
    }
  }

  return ''
}

function extractBestTextRoot($) {
  const candidateSelectors = [
    'article',
    'main',
    '.content',
    '.article',
    '.post',
    '.post-content',
    '.entry-content',
    '.article-content',
    '.main-content',
  ]

  const candidates = candidateSelectors
    .flatMap((selector) =>
      $(selector)
        .toArray()
        .map((element) => {
          const text = normalizeWhitespace($(element).text())
          return { selector, text }
        }),
    )
    .filter((candidate) => candidate.text.length > 0)
    .sort((left, right) => right.text.length - left.text.length)

  if (candidates.length > 0) {
    return candidates[0].text
  }

  return normalizeWhitespace($('body').text())
}

function sanitizeHtmlAndExtractContent(html) {
  const $ = load(html)

  $(
    [
      'script',
      'style',
      'noscript',
      'svg',
      'iframe',
      'nav',
      'footer',
      'header',
      'aside',
      'form',
      'button',
      'input',
      'select',
      'textarea',
      'template',
    ].join(','),
  ).remove()

  $('[aria-hidden="true"]').remove()

  const title = getFirstNonEmpty([
    $('meta[property="og:title"]').attr('content'),
    $('title').first().text(),
    $('h1').first().text(),
  ])

  const metaDescription = getFirstNonEmpty([
    $('meta[name="description"]').attr('content'),
    $('meta[property="og:description"]').attr('content'),
  ])

  const textContent = truncateText(extractBestTextRoot($), MAX_TEXT_CONTENT_LENGTH)

  return {
    title,
    metaDescription,
    textContent,
  }
}

function calculateWordCount(textContent) {
  return textContent.replace(/\s+/g, '').length
}

function parseAndValidateUrl(rawUrl) {
  const input = String(rawUrl ?? '').trim()

  if (!input) {
    throw createFetchWebsiteError('请输入需要抓取的网页 URL。', 400)
  }

  let parsedUrl

  try {
    parsedUrl = new URL(input)
  } catch {
    throw createFetchWebsiteError('请输入有效的网页 URL。', 400)
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw createFetchWebsiteError('请输入有效的网页 URL。', 400)
  }

  return parsedUrl.toString()
}

function buildHttpErrorMessage(status) {
  if (status === 403) {
    return '目标网页拒绝访问，可能存在访问限制或反爬策略。'
  }

  if (status === 404) {
    return '目标网页不存在，请检查 URL 是否正确。'
  }

  if (status >= 500) {
    return '目标网站暂时不可用，请稍后重试。'
  }

  return `抓取网页失败，目标网站返回状态码 ${status}。`
}

export async function fetchWebsiteContent(rawUrl) {
  const url = parseAndValidateUrl(rawUrl)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
      },
      redirect: 'follow',
      signal: controller.signal,
    })

    if (!response.ok) {
      throw createFetchWebsiteError(buildHttpErrorMessage(response.status), response.status)
    }

    const html = await response.text()
    const { title, metaDescription, textContent } = sanitizeHtmlAndExtractContent(html)

    if (!textContent) {
      throw createFetchWebsiteError('未能提取网页正文，可能该页面需要浏览器渲染、登录后访问或正文内容较少。', 422)
    }

    return {
      url,
      title,
      metaDescription,
      textContent,
      wordCount: calculateWordCount(textContent),
      status: 'success',
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw createFetchWebsiteError('抓取网页超时，请稍后重试或更换可公开访问的网页。', 408)
    }

    if (error?.status) {
      throw error
    }

    throw createFetchWebsiteError('抓取网页失败，请确认目标网页可公开访问。', 502)
  } finally {
    clearTimeout(timeoutId)
  }
}
