import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ChevronRight,
  Globe2,
  Landmark,
  Menu,
  Moon,
  PiggyBank,
  Sun,
} from 'lucide-react'
import { useCurrencies } from '../../context/CurrencyContext'
import { useFinance } from '../../context/FinanceContext'
import type { PageKey, Theme } from '../../types'
import { currentMonthKey, formatDate, daysUntil } from '../../lib/dates'
import { getBudgetProgress, getUpcomingMaturities, getUpcomingPending } from '../../lib/finance'
import { getSavingsGoalMetrics } from '../../lib/savings'
import { formatRate } from '../../lib/currencies'
import { formatCurrency, formatPercent } from '../../lib/format'
import { IconButton } from '../ui/Button'

const PAGE_LABELS: Record<PageKey, string> = {
  overview: 'Visão geral',
  expenses: 'Gastos & fluxo',
  savings: 'Poupança & metas',
  investments: 'Investimentos',
  currencies: 'Câmbio',
  settings: 'Configurações',
}

interface TopbarProps {
  activePage: PageKey
  theme: Theme
  onToggleTheme: () => void
  onOpenSidebar: () => void
  onNavigate: (page: PageKey) => void
}

interface AlertItem {
  id: string
  tone: 'danger' | 'warning' | 'info'
  icon: typeof Bell
  title: string
  description: string
  page: PageKey
}

function buildAlerts(
  data: ReturnType<typeof useFinance>['data'],
): AlertItem[] {
  const alerts: AlertItem[] = []
  const budgetRows = getBudgetProgress(data.transactions, data.budgets, currentMonthKey())
  budgetRows
    .filter((row) => row.status !== 'ok')
    .slice(0, 2)
    .forEach((row) => {
      alerts.push({
        id: `budget-${row.category}`,
        tone: row.status === 'over' ? 'danger' : 'warning',
        icon: AlertTriangle,
        title:
          row.status === 'over'
            ? `Orçamento de ${row.category} estourado`
            : `${row.category} perto do limite`,
        description:
          row.status === 'over'
            ? `${formatCurrency(row.spent)} gastos de ${formatCurrency(row.budget)} previstos`
            : `${Math.round(row.pct)}% do orçamento mensal já utilizado`,
        page: 'expenses',
      })
    })

  getUpcomingMaturities(data.investments, 120)
    .slice(0, 1)
    .forEach(({ investment, days }) => {
      alerts.push({
        id: `maturity-${investment.id}`,
        tone: 'info',
        icon: Landmark,
        title: `${investment.name} vence em breve`,
        description:
          days === 0
            ? 'Vencimento hoje — revise a alocação.'
            : `Vencimento em ${days} dias · ${formatCurrency(investment.currentValue ?? 0)}`,
        page: 'investments',
      })
    })

  data.savingsGoals.forEach((goal) => {
    if (!goal.targetDate || alerts.length >= 4) return
    const metrics = getSavingsGoalMetrics(goal, data.savingsMovements)
    const days = daysUntil(goal.targetDate)
    if (metrics.completed || days < 0 || days > 45) return
    alerts.push({
      id: `savings-${goal.id}`,
      tone: 'info',
      icon: PiggyBank,
      title: `${goal.name} está perto do prazo`,
      description: `${formatPercent(metrics.progress, 0)} concluído · faltam ${formatCurrency(metrics.remaining)}`,
      page: 'savings',
    })
  })

  getUpcomingPending(data.transactions, 1).forEach((transaction) => {
    const days = daysUntil(transaction.date)
    alerts.push({
      id: `pending-${transaction.id}`,
      tone: 'warning',
      icon: CalendarClock,
      title: 'Conta a vencer',
      description: `${transaction.description} · ${formatCurrency(transaction.amount)}${
        days >= 0 ? ` em ${days} dia${days === 1 ? '' : 's'}` : ''
      }`,
      page: 'expenses',
    })
  })

  return alerts.slice(0, 4)
}

export function Topbar({ activePage, theme, onToggleTheme, onOpenSidebar, onNavigate }: TopbarProps) {
  const { data } = useFinance()
  const { quotes, loading } = useCurrencies()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)
  const alerts = buildAlerts(data)
  const usd = quotes.USD
  const eur = quotes.EUR
  const tickerItems = [usd, eur].filter(Boolean)

  useEffect(() => {
    if (!notificationsOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!popoverRef.current?.contains(event.target as Node)) setNotificationsOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationsOpen])

  const dateLabel = formatDate(new Date(), "EEE, d 'de' MMM").replace(/^./, (char) => char.toUpperCase())

  return (
    <header className="topbar">
      <div className="topbar-left">
        <IconButton label="Abrir menu" className="mobile-menu-btn" onClick={onOpenSidebar}>
          <Menu size={19} />
        </IconButton>
        <div className="breadcrumb">
          <span>Aurum</span>
          <ChevronRight size={12} />
          <strong>{PAGE_LABELS[activePage]}</strong>
        </div>
        <span className="topbar-date">{dateLabel}</span>
      </div>
      <div className="topbar-actions">
        <button
          type="button"
          className="topbar-rates"
          onClick={() => onNavigate('currencies')}
          title="Abrir câmbio em tempo real"
        >
          <span className="topbar-rate-icon">
            <Globe2 size={14} />
          </span>
          {tickerItems.length ? (
            tickerItems.map((quote) => (
              <span className="topbar-rate" key={quote.code}>
                <span className="topbar-rate-code">{quote.code}</span>
                <strong>{formatRate(quote.bid)}</strong>
                {typeof quote.pctChange === 'number' ? (
                  <span className={`topbar-rate-change ${quote.pctChange >= 0 ? 'positive' : 'negative'}`}>
                    {formatPercent(quote.pctChange, 2, true)}
                  </span>
                ) : null}
              </span>
            ))
          ) : (
            <span className="topbar-rate topbar-rate-loading">
              {loading ? 'Carregando câmbio…' : 'Câmbio indisponível'}
            </span>
          )}
          <span className="topbar-rate-live" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="topbar-theme-toggle"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
        >
          <span className={`theme-toggle-track ${theme === 'light' ? 'theme-toggle-light' : ''}`}>
            <span className="theme-toggle-thumb">
              {theme === 'dark' ? <Moon size={12} /> : <Sun size={12} />}
            </span>
          </span>
          <span className="theme-label">{theme === 'dark' ? 'Wealth Dark' : 'Ledger Light'}</span>
        </button>

        <div className="notifications" ref={popoverRef}>
          <button
            type="button"
            className={`topbar-icon-button ${notificationsOpen ? 'topbar-icon-active' : ''}`}
            aria-label="Notificações"
            aria-expanded={notificationsOpen}
            onClick={() => setNotificationsOpen((current) => !current)}
          >
            <Bell size={18} />
            {alerts.length > 0 ? <span className="notification-dot" /> : null}
          </button>
          {notificationsOpen ? (
            <div className="notifications-popover">
              <div className="notifications-head">
                <div>
                  <strong>Central de alertas</strong>
                  <span>{alerts.length} pontos de atenção</span>
                </div>
                <span className="notifications-badge">{alerts.length}</span>
              </div>
              <div className="notifications-list">
                {alerts.length === 0 ? (
                  <div className="notifications-empty">
                    Tudo em ordem. Nenhum alerta no momento.
                  </div>
                ) : (
                  alerts.map((alert) => {
                    const Icon = alert.icon
                    return (
                      <button
                        type="button"
                        className={`notification-item notification-${alert.tone}`}
                        key={alert.id}
                        onClick={() => {
                          setNotificationsOpen(false)
                          onNavigate(alert.page)
                        }}
                      >
                        <span className="notification-icon">
                          <Icon size={16} />
                        </span>
                        <span className="notification-copy">
                          <strong>{alert.title}</strong>
                          <span>{alert.description}</span>
                        </span>
                        <ChevronRight size={14} />
                      </button>
                    )
                  })
                )}
              </div>
              <div className="notifications-foot">
                Alertas calculados a partir dos seus dados locais.
              </div>
            </div>
          ) : null}
        </div>

        <span className="topbar-separator" />
        <button
          type="button"
          className="topbar-profile"
          onClick={() => onNavigate('settings')}
          aria-label="Abrir configurações do perfil"
        >
          <span className="avatar avatar-sm">{data.settings.userName.slice(0, 1).toUpperCase()}</span>
          <span className="topbar-profile-copy">
            <strong>{data.settings.userName.split(' ')[0]}</strong>
            <span>Investidor</span>
          </span>
        </button>
      </div>
    </header>
  )
}
