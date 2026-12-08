import {
  ChartNoAxesCombined,
  Globe2,
  LayoutDashboard,
  PiggyBank,
  ReceiptText,
} from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import type { PageKey } from '../../types'

interface MobileNavProps {
  activePage: PageKey
  onNavigate: (page: PageKey) => void
}

const MOBILE_NAV_ITEMS: Array<{
  page: PageKey
  label: string
  icon: typeof LayoutDashboard
}> = [
  { page: 'overview', label: 'Início', icon: LayoutDashboard },
  { page: 'expenses', label: 'Gastos', icon: ReceiptText },
  { page: 'savings', label: 'Poupança', icon: PiggyBank },
  { page: 'investments', label: 'Carteira', icon: ChartNoAxesCombined },
  { page: 'currencies', label: 'Câmbio', icon: Globe2 },
]

export function MobileNav({ activePage, onNavigate }: MobileNavProps) {
  const { data } = useFinance()
  const pendingCount = data.transactions.filter(
    (transaction) => transaction.status === 'pendente',
  ).length

  return (
    <nav className="mobile-nav" aria-label="Navegação principal">
      {MOBILE_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const active = activePage === item.page
        return (
          <button
            key={item.page}
            type="button"
            className={`mobile-nav-item ${active ? 'mobile-nav-item-active' : ''}`.trim()}
            onClick={() => onNavigate(item.page)}
            aria-current={active ? 'page' : undefined}
          >
            <span className="mobile-nav-icon">
              <Icon size={20} strokeWidth={1.85} />
              {item.page === 'expenses' && pendingCount > 0 ? (
                <span className="mobile-nav-badge">{pendingCount > 9 ? '9+' : pendingCount}</span>
              ) : null}
            </span>
            <span className="mobile-nav-label">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
