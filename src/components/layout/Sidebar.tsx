import {
  ChartNoAxesCombined,
  ChevronRight,
  Globe2,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  ReceiptText,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCurrencies } from '../../context/CurrencyContext'
import { useFinance } from '../../context/FinanceContext'
import type { PageKey } from '../../types'
import { formatCurrency, formatPercent, initials } from '../../lib/format'
import { formatRate } from '../../lib/currencies'
import { Logo } from '../ui/Logo'
import { IconButton } from '../ui/Button'

interface SidebarProps {
  activePage: PageKey
  mobileOpen: boolean
  onCloseMobile: () => void
  onNavigate: (page: PageKey) => void
}

const NAV_ITEMS: Array<{ page: PageKey; label: string; icon: typeof LayoutDashboard }> = [
  { page: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { page: 'expenses', label: 'Gastos & fluxo', icon: ReceiptText },
  { page: 'savings', label: 'Poupança & metas', icon: PiggyBank },
  { page: 'investments', label: 'Investimentos', icon: ChartNoAxesCombined },
  { page: 'currencies', label: 'Câmbio', icon: Globe2 },
]

export function Sidebar({ activePage, mobileOpen, onCloseMobile, onNavigate }: SidebarProps) {
  const { data, portfolio, availableCash, savingsTotal } = useFinance()
  const { quotes } = useCurrencies()
  const { user, signOut } = useAuth()
  const pendingCount = data.transactions.filter((transaction) => transaction.status === 'pendente').length
  const usd = quotes.USD
  const savingsGoals = data.savingsGoals.length
  const navigate = (page: PageKey) => {
    onNavigate(page)
    onCloseMobile()
  }

  return (
    <>
      <div
        className={`sidebar-scrim ${mobileOpen ? 'sidebar-scrim-visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Logo />
          <IconButton label="Fechar menu" className="sidebar-close" onClick={onCloseMobile} size="sm">
            <X size={18} />
          </IconButton>
        </div>

        <nav className="sidebar-nav" aria-label="Navegação principal">
          <span className="nav-section-label">Principal</span>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activePage === item.page
            return (
              <button
                key={item.page}
                type="button"
                className={`nav-item ${active ? 'nav-item-active' : ''}`}
                onClick={() => navigate(item.page)}
                aria-current={active ? 'page' : undefined}
              >
                <span className="nav-icon">
                  <Icon size={18} strokeWidth={1.8} />
                </span>
                <span className="nav-label">{item.label}</span>
                {item.page === 'expenses' && pendingCount > 0 ? (
                  <span className="nav-badge">{pendingCount}</span>
                ) : null}
                {item.page === 'savings' && savingsGoals > 0 ? (
                  <span className="nav-count">{savingsGoals}</span>
                ) : null}
                {item.page === 'investments' && data.investments.length > 0 ? (
                  <span className="nav-count">{data.investments.length}</span>
                ) : null}
              </button>
            )
          })}

          <span className="nav-section-label nav-section-spaced">Sistema</span>
          <button
            type="button"
            className={`nav-item ${activePage === 'settings' ? 'nav-item-active' : ''}`}
            onClick={() => navigate('settings')}
            aria-current={activePage === 'settings' ? 'page' : undefined}
          >
            <span className="nav-icon">
              <Settings2 size={18} strokeWidth={1.8} />
            </span>
            <span className="nav-label">Configurações</span>
            <ChevronRight size={14} className="nav-chevron" />
          </button>
        </nav>

        <div className="sidebar-insights">
          <div className="sidebar-mini-card">
            <div className="sidebar-mini-head">
              <span className="sidebar-mini-label">Patrimônio investido</span>
              <ChartNoAxesCombined size={14} />
            </div>
            <strong>{formatCurrency(portfolio.current, 'BRL', { compact: true })}</strong>
            <div className="sidebar-mini-foot">
              <span>Caixa disponível</span>
              <span>{formatCurrency(availableCash, 'BRL', { compact: true })}</span>
            </div>
            <div className="sidebar-mini-foot">
              <span>Poupança em metas</span>
              <span>{formatCurrency(savingsTotal, 'BRL', { compact: true })}</span>
            </div>
          </div>
          <button type="button" className="sidebar-dollar" onClick={() => navigate('currencies')}>
            <span className="dollar-flag">US$</span>
            <span className="dollar-copy">
              <span>{usd ? 'Dólar ao vivo' : 'Dólar de referência'}</span>
              <strong>{usd ? formatRate(usd.bid) : formatCurrency(data.settings.usdRate, 'BRL')}</strong>
            </span>
            {usd && typeof usd.pctChange === 'number' ? (
              <span className={`sidebar-dollar-change ${usd.pctChange >= 0 ? 'positive' : 'negative'}`}>
                {formatPercent(usd.pctChange, 2, true)}
              </span>
            ) : (
              <ChevronRight size={14} />
            )}
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="local-status">
            <ShieldCheck size={14} />
            <span>{user?.isDemo ? 'Sessão de demonstração' : 'Dados salvos localmente'}</span>
            <span className="local-status-dot" />
          </div>
          <button type="button" className="sidebar-profile" onClick={() => navigate('settings')}>
            <span className="avatar">{initials(data.settings.userName)}</span>
            <span className="profile-copy">
              <strong>{data.settings.userName}</strong>
              <span>{user?.email ?? 'Perfil patrimonial'}</span>
            </span>
            <Settings2 size={15} />
          </button>
          <button type="button" className="sidebar-signout" onClick={signOut}>
            <LogOut size={14} />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>
    </>
  )
}
