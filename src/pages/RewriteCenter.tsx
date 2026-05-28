import { useState } from 'react'
import SectionCard from '../components/SectionCard'
import WorkspaceLayout from '../components/WorkspaceLayout'
import {
  articleStyleOptions,
  historyArticles,
  optimizeGoalOptions,
  optimizedRewriteResult,
  repurposeChannelOptions,
  repurposedRewriteResult,
  repurposeOutputOptions,
  repurposeToneOptions,
  rewriteStrengthOptions,
  wordAdjustOptions,
  type RewriteResult,
} from '../data/mockData'

type RewriteTab = 'optimize' | 'repurpose'

type OptimizeForm = {
  article: string
  originalContent: string
  goals: string[]
  strength: string
  style: string
  seoKeywords: string
  wordAdjust: string
}

type RepurposeForm = {
  article: string
  channel: string
  output: string
  audience: string
  tone: string
  keepKeywords: string
}

const initialOptimizeForm: OptimizeForm = {
  article: '玻尿酸保湿精华液产品介绍',
  originalContent:
    '当前文章已经具备基本结构，但标题转化感不足，长尾关键词覆盖偏少，且正文部分还可以进一步增强问题导向。',
  goals: ['提升专业度', '增强 SEO 关键词覆盖', '优化标题和摘要'],
  strength: '中度',
  style: '专业可信',
  seoKeywords: '玻尿酸保湿精华液, 敏感肌补水精华, 保湿精华液推荐',
  wordAdjust: '保持',
}

const initialRepurposeForm: RepurposeForm = {
  article: '玻尿酸保湿精华液产品介绍',
  channel: '公众号',
  output: '长文',
  audience: '关注护肤、希望快速理解产品价值的泛用户',
  tone: '专业',
  keepKeywords: '玻尿酸保湿精华液, 敏感肌, 补水修护',
}

function RewriteCenter() {
  const [activeTab, setActiveTab] = useState<RewriteTab>('optimize')
  const [workspaceTitle, setWorkspaceTitle] = useState('智能改写中心')
  const [optimizeForm, setOptimizeForm] = useState<OptimizeForm>(initialOptimizeForm)
  const [repurposeForm, setRepurposeForm] = useState<RepurposeForm>(initialRepurposeForm)
  const [saveStatus, setSaveStatus] = useState('已保存')
  const [toast, setToast] = useState('')
  const [result, setResult] = useState<RewriteResult>(optimizedRewriteResult)

  const updateOptimizeField = <K extends keyof OptimizeForm>(key: K, value: OptimizeForm[K]) => {
    setSaveStatus('编辑中')
    setToast('')
    setOptimizeForm((current) => ({ ...current, [key]: value }))
  }

  const updateRepurposeField = <K extends keyof RepurposeForm>(key: K, value: RepurposeForm[K]) => {
    setSaveStatus('编辑中')
    setToast('')
    setRepurposeForm((current) => ({ ...current, [key]: value }))
  }

  const toggleGoal = (goal: string) => {
    setSaveStatus('编辑中')
    setToast('')
    setOptimizeForm((current) => ({
      ...current,
      goals: current.goals.includes(goal)
        ? current.goals.filter((item) => item !== goal)
        : [...current.goals, goal],
    }))
  }

  const handleOptimize = () => {
    setResult(optimizedRewriteResult)
    setWorkspaceTitle(`智能改写中心 · ${optimizeForm.article}`)
    setSaveStatus('已保存')
    setToast('优化结果已生成')
  }

  const handleRepurpose = () => {
    setResult(repurposedRewriteResult)
    setWorkspaceTitle(`智能改写中心 · ${repurposeForm.channel}`)
    setSaveStatus('已保存')
    setToast('再利用内容已生成')
  }

  const leftPanel = (
    <div className="workspace-stack">
      <div className="tab-switcher">
        <button
          type="button"
          className={`tab-switcher__item ${activeTab === 'optimize' ? 'tab-switcher__item--active' : ''}`}
          onClick={() => setActiveTab('optimize')}
        >
          内容优化
        </button>
        <button
          type="button"
          className={`tab-switcher__item ${activeTab === 'repurpose' ? 'tab-switcher__item--active' : ''}`}
          onClick={() => setActiveTab('repurpose')}
        >
          内容再利用
        </button>
      </div>

      {activeTab === 'optimize' ? (
        <SectionCard title="内容优化" description="对已有文章进行质量提升和 SEO 优化。">
          <div className="form-grid">
            <label className="field field--full">
              <span>选择历史文章</span>
              <select value={optimizeForm.article} onChange={(event) => updateOptimizeField('article', event.target.value)}>
                {historyArticles.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--full">
              <span>原始内容输入框</span>
              <textarea rows={6} value={optimizeForm.originalContent} onChange={(event) => updateOptimizeField('originalContent', event.target.value)} />
            </label>
            <div className="field field--full">
              <span>优化目标</span>
              <div className="chip-group">
                {optimizeGoalOptions.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    className={`chip ${optimizeForm.goals.includes(goal) ? 'chip--active' : ''}`}
                    onClick={() => toggleGoal(goal)}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span>改写强度</span>
              <select value={optimizeForm.strength} onChange={(event) => updateOptimizeField('strength', event.target.value)}>
                {rewriteStrengthOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>文章风格</span>
              <select value={optimizeForm.style} onChange={(event) => updateOptimizeField('style', event.target.value)}>
                {articleStyleOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--full">
              <span>SEO 优化关键词</span>
              <textarea rows={3} value={optimizeForm.seoKeywords} onChange={(event) => updateOptimizeField('seoKeywords', event.target.value)} />
            </label>
            <label className="field field--full">
              <span>字数调整</span>
              <select value={optimizeForm.wordAdjust} onChange={(event) => updateOptimizeField('wordAdjust', event.target.value)}>
                {wordAdjustOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="workspace-action-bar workspace-action-bar--inline">
            <button type="button" className="button button--primary" onClick={handleOptimize}>
              开始优化
            </button>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="内容再利用" description="把已有 SEO 文章改写成适合其他渠道的内容版本。">
          <div className="form-grid">
            <label className="field field--full">
              <span>选择原始文章</span>
              <select value={repurposeForm.article} onChange={(event) => updateRepurposeField('article', event.target.value)}>
                {historyArticles.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>目标渠道</span>
              <select value={repurposeForm.channel} onChange={(event) => updateRepurposeField('channel', event.target.value)}>
                {repurposeChannelOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>输出形式</span>
              <select value={repurposeForm.output} onChange={(event) => updateRepurposeField('output', event.target.value)}>
                {repurposeOutputOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field--full">
              <span>目标受众</span>
              <textarea rows={3} value={repurposeForm.audience} onChange={(event) => updateRepurposeField('audience', event.target.value)} />
            </label>
            <label className="field">
              <span>语气风格</span>
              <select value={repurposeForm.tone} onChange={(event) => updateRepurposeField('tone', event.target.value)}>
                {repurposeToneOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>保留关键词</span>
              <input value={repurposeForm.keepKeywords} onChange={(event) => updateRepurposeField('keepKeywords', event.target.value)} />
            </label>
          </div>
          <div className="workspace-action-bar workspace-action-bar--inline">
            <button type="button" className="button button--primary" onClick={handleRepurpose}>
              生成再利用内容
            </button>
          </div>
        </SectionCard>
      )}
    </div>
  )

  const rightPanel = (
    <div className="workspace-stack">
      {toast ? <div className="toast-message toast-message--success">{toast}</div> : null}
      <SectionCard
        title="改写结果预览"
        description="展示改写后的标题、优化说明、正文和渠道适配建议。"
        aside={
          <div className="inline-actions">
            <button type="button" className="button button--secondary button--small">
              保存版本
            </button>
            <button type="button" className="button button--secondary button--small">
              复制内容
            </button>
            <button type="button" className="button button--secondary button--small">
              导出
            </button>
          </div>
        }
      >
        <article className="article-preview">
          <h1>{result.title}</h1>
          <p className="article-preview__lead">{result.summary}</p>
          {result.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </article>
        <div className="result-grid">
          <div className="result-card result-card--green">
            <strong>关键词覆盖提示</strong>
            <ul>
              {result.keywordTips.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="result-card result-card--pink">
            <strong>渠道适配建议</strong>
            <ul>
              {result.channelAdvice.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>
    </div>
  )

  return (
    <WorkspaceLayout
      title={workspaceTitle}
      subtitle="工作台模式：左侧配置优化目标与再利用参数，右侧实时展示 mock 改写结果。"
      statusLabel={saveStatus}
      onTitleChange={setWorkspaceTitle}
      left={leftPanel}
      right={rightPanel}
    />
  )
}

export default RewriteCenter
