import { useEffect, useState } from 'react'
import { MobileNav } from './components/layout/MobileNav'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { CustomizeDrawer } from './components/charts/CustomizeDrawer'
import { TransactionModal } from './components/modals/TransactionModal'
import { FinanceProvider } from './context/FinanceContext'
import { WidgetProvider } from './context/WidgetContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CurrencyProvider } from './context/CurrencyContext'
import { ToastProvider } from './components/ui/Toast'
import { OverviewPage } from './pages/OverviewPage'
import { ExpensesPage } from './pages/ExpensesPage'
import { SavingsPage } from './pages/SavingsPage'
import { InvestmentsPage } from './pages/InvestmentsPage'
import { CurrenciesPage } from './pages/CurrenciesPage'
import { SettingsPage } from './pages/SettingsPage'
import { AuthPage } from './pages/AuthPage'
import { THEME_KEY, getWidgetStorageKey, getUserStorageKey } from './config'
import type { PageKey, Theme, Transaction } from './types'

function loadTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // Ignore storage failures and use the wealth dark default.
  }
  return 'dark'
}

interface AppShellProps {
  theme: Theme
  onSetTheme: (theme: Theme) => void
}

function AppShell({ theme, onSetTheme }: AppShellProps) {
  const [activePage, setActivePage] = useState<PageKey>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [customizePage, setCustomizePage] = useState<'overview' | 'expenses' | 'investments' | null>(null)
  const [transactionModal, setTransactionModal] = useState<{
    open: boolean
    transaction: Transaction | null
  }>({ open: false, transaction: null })

  useEffect(() => {
    const titles: Record<PageKey, string> = {
      overview: 'Visão geral',
      expenses: 'Gastos & fluxo',
      savings: 'Poupança & metas',
      investments: 'Investimentos',
      currencies: 'Câmbio em tempo real',
      settings: 'Configurações',
    }
    document.title = `${titles[activePage]} · Aurum`
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activePage])

  const navigate = (page: PageKey) => {
    setActivePage(page)
    setSidebarOpen(false)
    setCustomizePage(null)
  }

  const openNewTransaction = () => setTransactionModal({ open: true, transaction: null })
  const editTransaction = (transaction: Transaction) =>
    setTransactionModal({ open: true, transaction })

  const openCustomize = (page: 'overview' | 'expenses' | 'investments') => {
    setCustomizePage(page)
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onNavigate={navigate}
      />
      <div className="app-main">
        <Topbar
          activePage={activePage}
          theme={theme}
          onToggleTheme={() => onSetTheme(theme === 'dark' ? 'light' : 'dark')}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNavigate={navigate}
        />
        <main className="page-container" key={activePage}>
          {activePage === 'overview' ? (
            <OverviewPage
              onCustomize={() => openCustomize('overview')}
              onNewTransaction={openNewTransaction}
              onEditTransaction={editTransaction}
              onNavigate={navigate}
            />
          ) : null}
          {activePage === 'expenses' ? (
            <ExpensesPage
              onCustomize={() => openCustomize('expenses')}
              onNewTransaction={openNewTransaction}
              onEditTransaction={editTransaction}
            />
          ) : null}
          {activePage === 'savings' ? <SavingsPage onNavigate={navigate} /> : null}
          {activePage === 'investments' ? (
            <InvestmentsPage onCustomize={() => openCustomize('investments')} />
          ) : null}
          {activePage === 'currencies' ? <CurrenciesPage /> : null}
          {activePage === 'settings' ? (
            <SettingsPage theme={theme} onSetTheme={onSetTheme} />
          ) : null}
        </main>
      </div>

      <MobileNav activePage={activePage} onNavigate={navigate} />

      <TransactionModal
        open={transactionModal.open}
        transaction={transactionModal.transaction}
        onClose={() => setTransactionModal({ open: false, transaction: null })}
      />
      <CustomizeDrawer page={customizePage} onClose={() => setCustomizePage(null)} />
    </div>
  )
}

function AuthenticatedApp({ theme, onSetTheme }: AppShellProps) {
  const { user } = useAuth()
  if (!user) return <AuthPage theme={theme} onToggleTheme={() => onSetTheme(theme === 'dark' ? 'light' : 'dark')} />

  return (
    <FinanceProvider
      key={user.id}
      storageKey={getUserStorageKey(user.id)}
      starter={user.starter}
      userName={user.name}
    >
      <CurrencyProvider>
        <WidgetProvider storageKey={getWidgetStorageKey(user.id)}>
          <AppShell theme={theme} onSetTheme={onSetTheme} />
        </WidgetProvider>
      </CurrencyProvider>
    </FinanceProvider>
  )
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(loadTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const themeColor = theme === 'dark' ? '#0B1117' : '#F3F0E9'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor)
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Theme persistence is a progressive enhancement.
    }
  }, [theme])

  return (
    <AuthProvider>
      <ToastProvider>
        <AuthenticatedApp theme={theme} onSetTheme={setTheme} />
      </ToastProvider>
    </AuthProvider>
  )
}
