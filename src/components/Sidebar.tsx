import { useState } from 'react'
import type { NavigationItem, RouteId } from '../data/mockData'

type SidebarAccount = {
  id: string
  name: string
  email: string
}

const DEFAULT_ACCOUNTS: SidebarAccount[] = [
  { id: 'account-001', name: 'Hanyi Xu', email: 'veronikaxu1258@gmail.com' },
  { id: 'account-002', name: '企业运营账号', email: 'marketing@example.com' },
  { id: 'account-003', name: '产品经理作品集账号', email: 'pm-portfolio@example.com' },
]

function getAvatarText(name: string) {
  const parts = name
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)

  if (!parts.length) return 'HX'

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

type SidebarProps = {
  currentRoute: RouteId
  items: NavigationItem[]
}

function Sidebar({ currentRoute, items }: SidebarProps) {
  const [accounts, setAccounts] = useState<SidebarAccount[]>(DEFAULT_ACCOUNTS)
  const [activeAccountId, setActiveAccountId] = useState<string | null>(DEFAULT_ACCOUNTS[0].id)
  const [selectedAccountId, setSelectedAccountId] = useState<string>(DEFAULT_ACCOUNTS[0].id)
  const [isSwitchModalOpen, setIsSwitchModalOpen] = useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [toast, setToast] = useState('')

  const isDashboard = currentRoute === 'dashboard'
  const activeAccount = accounts.find((account) => account.id === activeAccountId) ?? null

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast('')
    }, 2200)
  }

  const openSwitchModal = () => {
    setSelectedAccountId(activeAccountId ?? accounts[0]?.id ?? '')
    setNewEmail('')
    setIsSwitchModalOpen(true)
  }

  const handleConfirmSwitch = () => {
    const nextAccount = accounts.find((account) => account.id === selectedAccountId)
    if (!nextAccount) return

    setActiveAccountId(nextAccount.id)
    setIsSwitchModalOpen(false)
    showToast('已切换账号。')
  }

  const handleAddAccount = () => {
    const normalizedEmail = newEmail.trim()
    if (!normalizedEmail) return

    const nextAccount: SidebarAccount = {
      id: `account-${Date.now()}`,
      name: normalizedEmail.split('@')[0] || '新账号',
      email: normalizedEmail,
    }

    setAccounts((current) => [...current, nextAccount])
    setSelectedAccountId(nextAccount.id)
    setNewEmail('')
    showToast('已添加账号。')
  }

  const handleConfirmLogout = () => {
    setActiveAccountId(null)
    setIsLogoutModalOpen(false)
    showToast('已退出登录')
  }

  return (
    <>
      <aside className="sidebar">
        {isDashboard ? (
          <div className="sidebar__workspace">
            <div className="sidebar__workspace-header">
              <span className="sidebar__eyebrow">当前工作区</span>
              {toast ? <div className="sidebar__toast">{toast}</div> : null}
            </div>
            <strong className="sidebar__workspace-name">企业内容运营团队</strong>

            {activeAccount ? (
              <div className="sidebar__account-card">
                <div className="sidebar__avatar" aria-hidden="true">
                  {getAvatarText(activeAccount.name)}
                </div>
                <div className="sidebar__account-info">
                  <strong>{activeAccount.name}</strong>
                  <span>{activeAccount.email}</span>
                </div>
              </div>
            ) : (
              <div className="sidebar__account-card sidebar__account-card--logged-out">
                <div className="sidebar__avatar sidebar__avatar--muted" aria-hidden="true">
                  --
                </div>
                <div className="sidebar__account-info">
                  <strong>未登录</strong>
                  <span>可切换 mock 账号继续体验 Demo。</span>
                </div>
              </div>
            )}

            <div className="sidebar__workspace-actions">
              <button type="button" className="button button--secondary button--small" onClick={openSwitchModal}>
                {activeAccount ? '切换账号' : '登录 / 切换账号'}
              </button>
              {activeAccount ? (
                <button
                  type="button"
                  className="button button--secondary button--small"
                  onClick={() => setIsLogoutModalOpen(true)}
                >
                  退出登录
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="sidebar__brand">
            <span className="sidebar__eyebrow">AI PM Portfolio</span>
            <h1>企业 SEO 文章自动生成发布助手</h1>
            <p>面向企业内容运营团队的 AI Web App Demo，用于展示知识沉淀、文章生成、改写复用与发布链路。</p>
          </div>
        )}

        <nav className="sidebar__nav" aria-label="主导航">
          {items.map((item) => (
            <a
              key={item.id}
              href={item.id === 'dashboard' ? '#' : `#${item.id}`}
              className={`sidebar__link ${currentRoute === item.id ? 'sidebar__link--active' : ''}`}
            >
              <span className="sidebar__link-title">{item.label}</span>
              <span className="sidebar__link-helper">{item.helper}</span>
            </a>
          ))}
        </nav>

        {!isDashboard ? (
          <div className="sidebar__note">
            <span className="sidebar__note-tag">Stage 1</span>
            <p>当前阶段聚焦整体产品框架、Dashboard、AI文章生成工作台与智能改写中心基础体验。</p>
          </div>
        ) : null}
      </aside>

      {isDashboard && isSwitchModalOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsSwitchModalOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="switch-account-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="switch-account-title">切换账号 / 登录</h2>
                <p>选择一个账号继续使用，或添加新的邮箱账号。</p>
              </div>
            </div>

            <div className="account-switcher">
              {accounts.map((account) => {
                const isSelected = selectedAccountId === account.id
                const isCurrent = activeAccountId === account.id

                return (
                  <button
                    key={account.id}
                    type="button"
                    className={`account-option ${isSelected ? 'account-option--selected' : ''}`}
                    onClick={() => setSelectedAccountId(account.id)}
                  >
                    <div className="account-option__main">
                      <div className="sidebar__avatar sidebar__avatar--small" aria-hidden="true">
                        {getAvatarText(account.name)}
                      </div>
                      <div className="account-option__info">
                        <strong>{account.name}</strong>
                        <span>{account.email}</span>
                      </div>
                    </div>
                    {isCurrent ? <span className="account-option__tag">当前账号</span> : null}
                  </button>
                )
              })}
            </div>

            <div className="account-add">
              <label className="field field--full">
                <span>添加其他邮箱</span>
                <input
                  value={newEmail}
                  placeholder="请输入邮箱地址"
                  onChange={(event) => setNewEmail(event.target.value)}
                />
              </label>
              <button type="button" className="button button--secondary" onClick={handleAddAccount}>
                添加账号
              </button>
            </div>

            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setIsSwitchModalOpen(false)}>
                取消
              </button>
              <button type="button" className="button button--primary" onClick={handleConfirmSwitch}>
                确认切换
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isDashboard && isLogoutModalOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsLogoutModalOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-card__header">
              <div>
                <h2 id="logout-confirm-title">确认退出登录？</h2>
                <p>退出后将返回未登录状态，当前 Demo 数据不会丢失。</p>
              </div>
            </div>

            <div className="modal-card__actions">
              <button type="button" className="button button--secondary" onClick={() => setIsLogoutModalOpen(false)}>
                取消
              </button>
              <button type="button" className="button button--primary" onClick={handleConfirmLogout}>
                确认退出
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default Sidebar
