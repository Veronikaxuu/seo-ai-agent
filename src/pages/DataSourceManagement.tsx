import { useMemo, useState } from 'react'
import DataSourceTable from '../components/DataSourceTable'
import MockResultPanel from '../components/MockResultPanel'
import SectionCard from '../components/SectionCard'
import {
  articleMaterialTypeOptions,
  configuredDataSources,
  contentExtractionOptions,
  fileTypeOptions,
  getArticleParsedResult,
  getFileParsedResult,
  getWebsiteParsedResult,
  uploadedFileNames,
  websiteSourceTypeOptions,
} from '../data/mockData'

type WebsiteForm = {
  name: string
  url: string
  sourceType: string
  extractionMode: string
  manualContent: string
}

type FileForm = {
  fileType: string
}

type ArticleForm = {
  sourceName: string
  articleUrl: string
  articleTitle: string
  articleContent: string
  keywords: string
  materialType: string
}

const initialWebsiteForm: WebsiteForm = {
  name: '企业官网首页',
  url: 'https://example.com',
  sourceType: '企业官网',
  extractionMode: '智能识别正文（推荐）',
  manualContent: '',
}

const initialFileForm: FileForm = {
  fileType: '产品介绍',
}

const initialArticleForm: ArticleForm = {
  sourceName: '行业前沿资讯',
  articleUrl: 'https://example.com/article',
  articleTitle: '2026年美妆行业内容趋势',
  articleContent: '',
  keywords: '敏感肌, 补水, 行业趋势',
  materialType: '行业资讯',
}

function DataSourceManagement() {
  const [websiteForm, setWebsiteForm] = useState<WebsiteForm>(initialWebsiteForm)
  const [fileForm, setFileForm] = useState<FileForm>(initialFileForm)
  const [articleForm, setArticleForm] = useState<ArticleForm>(initialArticleForm)
  const [websiteParsed, setWebsiteParsed] = useState(false)
  const [fileParsed, setFileParsed] = useState(false)
  const [articleParsed, setArticleParsed] = useState(false)
  const [toast, setToast] = useState('')

  const uploadedFilesText = useMemo(() => `${uploadedFileNames.length} 个 mock 文件待处理`, [])

  const saveToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast('')
    }, 2200)
  }

  return (
    <div className="data-source-page">
      <section className="page-title-banner">
        <div>
          <span className="page-title-banner__tag">Knowledge Base</span>
          <h1>数据源管理</h1>
          <p>通过官网网页、公司资料和行业文章沉淀企业内容知识库，为 AI SEO 文章生成提供知识来源。</p>
        </div>
        {toast ? <div className="toast-message toast-message--success">{toast}</div> : null}
      </section>

      <SectionCard
        title="官网网页抓取"
        description="输入单个公开网页 URL 或手动粘贴正文，模拟抓取网页内容并由 AI 提取企业信息。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="form-grid">
              <label className="field field--full">
                <span>数据源名称</span>
                <input
                  value={websiteForm.name}
                  placeholder="例如：企业官网首页"
                  onChange={(event) => setWebsiteForm((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>网页 URL</span>
                <input
                  value={websiteForm.url}
                  placeholder="https://example.com"
                  onChange={(event) => setWebsiteForm((current) => ({ ...current, url: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>数据源类型</span>
                <select
                  value={websiteForm.sourceType}
                  onChange={(event) => setWebsiteForm((current) => ({ ...current, sourceType: event.target.value }))}
                >
                  {websiteSourceTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>内容提取方式</span>
                <select
                  value={websiteForm.extractionMode}
                  onChange={(event) =>
                    setWebsiteForm((current) => ({ ...current, extractionMode: event.target.value }))
                  }
                >
                  {contentExtractionOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              {websiteForm.extractionMode === '手动粘贴正文' ? (
                <label className="field field--full">
                  <span>正文输入框</span>
                  <textarea
                    rows={5}
                    placeholder="粘贴网页正文内容，用于模拟解析"
                    value={websiteForm.manualContent}
                    onChange={(event) =>
                      setWebsiteForm((current) => ({ ...current, manualContent: event.target.value }))
                    }
                  />
                </label>
              ) : null}
            </div>

            <div className="module-actions">
              <button type="button" className="button button--secondary" onClick={() => setWebsiteParsed(true)}>
                测试抓取内容
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => saveToast('已保存到企业内容知识库')}
              >
                保存为数据源
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {websiteParsed ? (
              <MockResultPanel
                title="Mock 抓取 / 解析结果"
                description="模拟抓取网页正文并提取企业信息，供后续 AI 文章生成引用。"
                statusLabel="已解析"
                statusTone="green"
                items={getWebsiteParsedResult(websiteForm.sourceType)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--purple">
                <strong>待测试抓取内容</strong>
                <p>点击“测试抓取内容”后，将在这里展示页面标题、摘要、企业信息和关键词建议等 mock 解析结果。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 支持单个公开网页 URL 和手动粘贴正文；暂不支持自动爬取完整站点、定时抓取、登录页面抓取和复杂反爬处理。
        </div>
      </SectionCard>

      <SectionCard
        title="公司资料知识库上传"
        description="上传企业资料文件并模拟 AI 解析结果，沉淀为公司资料知识库。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="upload-dropzone">
              <strong>点击或拖拽上传公司资料</strong>
              <p>支持 PDF / Word / txt / Markdown</p>
              <span>单文件建议：10MB 以内</span>
            </div>

            <div className="form-grid">
              <label className="field field--full">
                <span>文件类型</span>
                <select
                  value={fileForm.fileType}
                  onChange={(event) => setFileForm({ fileType: event.target.value })}
                >
                  {fileTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="uploaded-file-list">
              <div className="field__row">
                <span>已上传文件列表</span>
                <span>{uploadedFilesText}</span>
              </div>
              {uploadedFileNames.map((fileName) => (
                <div key={fileName} className="uploaded-file-item">
                  <strong>{fileName}</strong>
                  <span>{fileForm.fileType}</span>
                </div>
              ))}
            </div>

            <div className="module-actions">
              <button type="button" className="button button--secondary" onClick={() => setFileParsed(true)}>
                解析文件
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => saveToast('文件已保存到企业内容知识库')}
              >
                保存到知识库
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {fileParsed ? (
              <MockResultPanel
                title="Mock AI 解析结果"
                description="模拟从公司资料中提取产品信息、目标客户和可用于文章生成的主题。"
                statusLabel="已解析"
                statusTone="green"
                items={getFileParsedResult(fileForm.fileType)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--pink">
                <strong>待解析文件</strong>
                <p>点击“解析文件”后，将在这里展示文档摘要、产品信息、行业关键词和可生成文章主题等 mock 结果。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 先支持 PDF / Word / txt / Markdown 的文本类资料解析模拟；Excel、PPT、扫描版 PDF OCR、多文件向量检索和引用溯源作为后续规划。
        </div>
      </SectionCard>

      <SectionCard
        title="公众号 / 行业文章导入"
        description="通过链接或正文粘贴导入公众号文章、行业文章或竞品内容，作为 SEO 文章生成参考资料。"
      >
        <div className="source-module">
          <div className="source-module__form">
            <div className="form-grid">
              <label className="field">
                <span>文章来源名称</span>
                <input
                  value={articleForm.sourceName}
                  placeholder="例如：行业前沿资讯"
                  onChange={(event) => setArticleForm((current) => ({ ...current, sourceName: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>文章链接</span>
                <input
                  value={articleForm.articleUrl}
                  placeholder="粘贴公众号文章链接或行业文章链接"
                  onChange={(event) => setArticleForm((current) => ({ ...current, articleUrl: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>文章标题</span>
                <input
                  value={articleForm.articleTitle}
                  placeholder="例如：2026年美妆行业内容趋势"
                  onChange={(event) => setArticleForm((current) => ({ ...current, articleTitle: event.target.value }))}
                />
              </label>
              <label className="field field--full">
                <span>文章正文</span>
                <textarea
                  rows={5}
                  placeholder="如果链接无法解析，可手动粘贴文章正文"
                  value={articleForm.articleContent}
                  onChange={(event) =>
                    setArticleForm((current) => ({ ...current, articleContent: event.target.value }))
                  }
                />
              </label>
              <label className="field">
                <span>关键词标签</span>
                <input
                  value={articleForm.keywords}
                  placeholder="多个关键词用逗号分隔"
                  onChange={(event) => setArticleForm((current) => ({ ...current, keywords: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>资料类型</span>
                <select
                  value={articleForm.materialType}
                  onChange={(event) =>
                    setArticleForm((current) => ({ ...current, materialType: event.target.value }))
                  }
                >
                  {articleMaterialTypeOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="module-actions">
              <button type="button" className="button button--secondary" onClick={() => setArticleParsed(true)}>
                解析文章
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => saveToast('已保存为行业参考资料')}
              >
                保存为行业参考资料
              </button>
            </div>
          </div>

          <div className="source-module__result">
            {articleParsed ? (
              <MockResultPanel
                title="Mock AI 解析结果"
                description="模拟提炼文章摘要、核心观点和可复用选题，进入参考资料库。"
                statusLabel="已加入参考资料库"
                statusTone="green"
                items={getArticleParsedResult(articleForm.materialType)}
              />
            ) : (
              <div className="result-placeholder result-placeholder--yellow">
                <strong>待解析文章</strong>
                <p>点击“解析文章”后，将在这里展示文章摘要、核心观点、行业关键词、可复用选题和参考价值标签。</p>
              </div>
            )}
          </div>
        </div>

        <div className="module-note">
          V1 支持文章链接导入和手动正文粘贴；公众号 ID 自动抓取、定时抓取、关键词过滤自动采集作为后续规划。
        </div>
      </SectionCard>

      <SectionCard title="已配置数据源列表" description="统一查看当前已入库的官网、文件和文章类数据源。">
        <DataSourceTable rows={configuredDataSources} />
      </SectionCard>
    </div>
  )
}

export default DataSourceManagement
