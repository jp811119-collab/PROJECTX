import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartPie,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  LayoutDashboard,
  ListFilter,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Target,
  TrendingUp,
  WalletCards,
  Wifi,
} from 'lucide-react'
import { ChartWidget } from '../components/charts/ChartWidget'
import { FinancialChart } from '../components/charts/FinancialChart'
import { BudgetModal } from '../components/modals/BudgetModal'
import { ActionMenu } from '../components/ui/ActionMenu'
import { Badge, StatusBadge } from '../components/ui/Badges'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Field, Select } from '../components/ui/Field'
import { KpiCard } from '../components/ui/KpiCard'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { useToast } from '../components/ui/Toast'
import {
  CARDS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PERIODS,
  getCategoryMeta,
  getPaymentMethod,
} from '../config'
import { useFinance } from '../context/FinanceContext'
import { exportTransactionsCsv } from '../lib/backup'
import {
  formatDate,
  formatDateShort,
  getMonthKeys,
  getPeriodBounds,
  monthLabel,
  nextDueDate,
} from '../lib/dates'
import {
  getBudgetProgress,
  getBudgetSummary,
  getBudgetVsActualData,
  getCardInvoice,
  getCategoryBreakdown,
  getFutureInstallments,
  getMonthlyFlowData,
  getPaymentBreakdown,
  getPeriodStatsForRange,
  getTransactionsInBounds,
  getTransactionsInPeriod,
  safeDivide,
  sum,
} from '../lib/finance'
import { formatCurrency, formatPercent } from '../lib/format'
import type { PeriodKey, Transaction } from '../types'

interface ExpensesPageProps {
  onCustomize: () => void
  onNewTransaction: () => void
  onEditTransaction: (transaction: Transaction) => void
}

type ExpenseTab = 'overview' | 'categories' | 'cards' | 'transactions'

const EMERALD = '#10B981'
const RED = '#EF4444'
const GOLD = '#F59E0B'
const BLUE = '#3B82F6'
const CYAN = '#06B6D4'

const TABS: Array<{ value: ExpenseTab; label: string; icon: typeof LayoutDashboard }> = [
  { value: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { value: 'categories', label: 'Categorias & orçamento', icon: ChartPie },
  { value: 'cards', label: 'Cartões & parcelas', icon: CreditCard },
  { value: 'transactions', label: 'Extrato', icon: ListFilter },
]

function percentChange(current: number, previous: number): number | null {
  if (!previous) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

export function ExpensesPage({
  onCustomize,
  onNewTransaction,
  onEditTransaction,
}: ExpensesPageProps) {
  const { data, dispatch, availableCash } = useFinance()
  const { notify } = useToast()
  const [period, setPeriod] = useState<PeriodKey>('1m')
  const [tab, setTab] = useState<ExpenseTab>('overview')
  const [budgetOpen, setBudgetOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'receita' | 'despesa'>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pago' | 'pendente'>('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const stats = useMemo(
    () => getPeriodStatsForRange(data.transactions, period),
    [data.transactions, period],
  )
  const monthlyFlow = useMemo(() => getMonthlyFlowData(data.transactions, '6m'), [data.transactions])
  const currentMonth = new Date().toISOString().slice(0, 7)
  const budgetRows = useMemo(
    () => getBudgetProgress(data.transactions, data.budgets, currentMonth),
    [data.transactions, data.budgets, currentMonth],
  )
  const budgetSummary = getBudgetSummary(budgetRows)
  const periodTransactions = useMemo(
    () => getTransactionsInPeriod(data.transactions, period),
    [data.transactions, period],
  )
  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(periodTransactions, 'despesa'),
    [periodTransactions],
  )
  const flowData = getMonthlyFlowData(data.transactions, period)
  const budgetChartData = getBudgetVsActualData(data.transactions, data.budgets, period).map(
    (row) => ({
      ...row,
      diferenca: row.realizado - row.orcado,
    }),
  )
  const budgetSpark = budgetRows.map((row) => row.pct)
  const expenseSpark = monthlyFlow.map((row) => row.despesas)
  const incomeSpark = monthlyFlow.map((row) => row.receitas)
  const balanceSpark = monthlyFlow.map((row) => row.saldo)
  const savingsSpark = monthlyFlow.map((row) =>
    row.receitas > 0 ? ((row.receitas - row.despesas) / row.receitas) * 100 : 0,
  )

  const incomeChange = percentChange(stats.current.income, stats.previous.income)
  const expenseChange = percentChange(stats.current.expense, stats.previous.expense)
  const balanceChange = percentChange(stats.current.balance, stats.previous.balance)
  const savingsChange = stats.current.savingsRate - stats.previous.savingsRate

  const categories = useMemo(() => {
    const all = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]
    return Array.from(new Set(all.map((category) => category.name)))
  }, [])

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase()
    return getTransactionsInPeriod(data.transactions, period)
      .filter((transaction) => typeFilter === 'all' || transaction.type === typeFilter)
      .filter((transaction) => categoryFilter === 'all' || transaction.category === categoryFilter)
      .filter((transaction) => statusFilter === 'all' || transaction.status === statusFilter)
      .filter(
        (transaction) => methodFilter === 'all' || transaction.paymentMethod === methodFilter,
      )
      .filter((transaction) => {
        if (!term) return true
        return (
          transaction.description.toLowerCase().includes(term) ||
          transaction.category.toLowerCase().includes(term) ||
          transaction.subcategory.toLowerCase().includes(term) ||
          (transaction.notes ?? '').toLowerCase().includes(term)
        )
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [data.transactions, period, typeFilter, categoryFilter, statusFilter, methodFilter, search])

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize))
  const visibleTransactions = filteredTransactions.slice((page - 1) * pageSize, page * pageSize)

  useEffect(() => {
    setPage(1)
  }, [search, typeFilter, categoryFilter, statusFilter, methodFilter, period])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const activeFilterCount = [
    typeFilter !== 'all',
    categoryFilter !== 'all',
    statusFilter !== 'all',
    methodFilter !== 'all',
  ].filter(Boolean).length

  const resetFilters = () => {
    setSearch('')
    setTypeFilter('all')
    setCategoryFilter('all')
    setStatusFilter('all')
    setMethodFilter('all')
  }

  const futureInstallments = useMemo(() => getFutureInstallments(data.transactions), [data.transactions])
  const installmentGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        purchaseId: string
        description: string
        card: string
        next: Transaction
        count: number
        total: number
      }
    >()
    futureInstallments.forEach((transaction) => {
      const key = transaction.purchaseId ?? transaction.id
      const current = groups.get(key)
      if (!current) {
        groups.set(key, {
          purchaseId: key,
          description: transaction.description,
          card: transaction.card ?? '—',
          next: transaction,
          count: 1,
          total: transaction.amount,
        })
      } else {
        current.count += 1
        current.total += transaction.amount
      }
    })
    return Array.from(groups.values()).sort((a, b) => a.next.date.localeCompare(b.next.date))
  }, [futureInstallments])

  const invoiceMonths = Array.from({ length: 4 }, (_, index) => {
    const date = new Date(new Date().getFullYear(), new Date().getMonth() + index, 1)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  })

  const cardInvoices = CARDS.map((card) => {
    const invoice = getCardInvoice(data.transactions, card.name, currentMonth)
    return { ...card, invoice, due: nextDueDate(card.dueDay) }
  })
  const projectedInvoices = invoiceMonths.map((month) => {
    const totals = CARDS.map((card) => getCardInvoice(data.transactions, card.name, month))
    return {
      month,
      total: sum(totals.map((invoice) => invoice.total)),
      pending: sum(totals.map((invoice) => invoice.pending)),
    }
  })
  const maxProjected = Math.max(...projectedInvoices.map((invoice) => invoice.total), 1)

  const categoryRowsByBudget = budgetRows
  const overBudgetCount = budgetSummary.overCount
  const topCategory = categoryBreakdown[0]

  const buildTransactionActions = (transaction: Transaction) => [
    {
      label: 'Editar',
      icon: <Pencil size={14} />,
      onClick: () => onEditTransaction(transaction),
    },
    {
      label: 'Duplicar',
      icon: <ReceiptText size={14} />,
      onClick: () => {
        dispatch({ type: 'DUPLICATE_TRANSACTION', id: transaction.id })
        notify('Lançamento duplicado como pendente.')
      },
    },
    {
      label: 'Excluir',
      icon: <ReceiptText size={14} />,
      tone: 'danger' as const,
      divider: true,
      onClick: () => setDeleteTarget(transaction),
    },
  ]

  return (
    <div className="page expenses-page">
      <PageHeader
        kicker="Controle de gastos"
        title="Gastos & fluxo de caixa"
        subtitle="Entenda para onde vai cada real, acompanhe orçamentos e antecipe suas faturas."
        meta={
          <div className="page-meta-group">
            <span className="page-meta-chip">
              <WalletCards size={13} /> Caixa disponível {formatCurrency(availableCash)}
            </span>
            {overBudgetCount > 0 ? (
              <span className="page-meta-chip page-meta-warning">
                <span className="live-dot live-dot-warning" />
                {overBudgetCount} categoria{overBudgetCount > 1 ? 's' : ''} acima do orçamento
              </span>
            ) : (
              <span className="page-meta-chip">
                <span className="live-dot" /> Orçamento sob controle
              </span>
            )}
          </div>
        }
        actions={
          <>
            <div className="page-period-control">
              <CalendarDays size={15} />
              <Select
                aria-label="Período dos indicadores"
                value={period}
                onChange={(event) => setPeriod(event.target.value as PeriodKey)}
              >
                {PERIODS.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="secondary"
              icon={<SlidersHorizontal size={16} />}
              onClick={onCustomize}
            >
              Personalizar
            </Button>
            <Button variant="primary" icon={<Plus size={16} />} onClick={onNewTransaction}>
              Novo lançamento
            </Button>
          </>
        }
      />

      <section className="kpi-grid kpi-grid-expenses" aria-label="Indicadores de gastos">
        <KpiCard
          label="Receitas"
          value={formatCurrency(stats.current.income)}
          icon={ArrowDownLeft}
          accent={EMERALD}
          valueTone="positive"
          delta={
            incomeChange === null
              ? undefined
              : {
                  label: formatPercent(incomeChange, 1, true),
                  tone: incomeChange >= 0 ? 'positive' : 'negative',
                }
          }
          footnote={period === 'all' ? 'todo o período' : 'vs. período anterior'}
          sparkData={incomeSpark}
        />
        <KpiCard
          label="Despesas"
          value={formatCurrency(stats.current.expense)}
          icon={ArrowUpRight}
          accent={RED}
          valueTone="negative"
          delta={
            expenseChange === null
              ? undefined
              : {
                  label: formatPercent(expenseChange, 1, true),
                  tone: expenseChange <= 0 ? 'positive' : 'negative',
                }
          }
          footnote={
            stats.current.pendingExpense > 0
              ? `${formatCurrency(stats.current.pendingExpense)} a pagar`
              : 'todas pagas'
          }
          sparkData={expenseSpark}
        />
        <KpiCard
          label="Saldo do período"
          value={formatCurrency(stats.current.balance)}
          icon={TrendingUp}
          accent={GOLD}
          valueTone={stats.current.balance >= 0 ? 'gold' : 'negative'}
          delta={
            balanceChange === null
              ? undefined
              : {
                  label: formatPercent(balanceChange, 1, true),
                  tone: balanceChange >= 0 ? 'positive' : 'negative',
                }
          }
          footnote="receitas menos despesas"
          sparkData={balanceSpark}
        />
        <KpiCard
          label="Taxa de poupança"
          value={formatPercent(stats.current.savingsRate, 1)}
          icon={Target}
          accent={CYAN}
          delta={
            period === 'all'
              ? undefined
              : {
                  label: `${savingsChange >= 0 ? '+' : ''}${savingsChange
                    .toFixed(1)
                    .replace('.', ',')} p.p.`,
                  tone: savingsChange >= 0 ? 'positive' : 'negative',
                }
          }
          footnote="do saldo sobre as receitas"
          sparkData={savingsSpark}
        />
        <KpiCard
          label="Orçamento usado"
          value={formatPercent(budgetSummary.pct, 0)}
          icon={ChartPie}
          accent={budgetSummary.pct > 100 ? RED : GOLD}
          delta={{
            label:
              budgetSummary.overCount > 0
                ? `${budgetSummary.overCount} acima do limite`
                : 'dentro do planejado',
            tone: budgetSummary.overCount > 0 ? 'negative' : 'positive',
          }}
          footnote={`${formatCurrency(budgetSummary.totalSpent)} de ${formatCurrency(
            budgetSummary.totalBudget,
          )} neste mês`}
          sparkData={budgetSpark}
        />
      </section>

      <div className="section-tabs-row">
        <div className="section-tabs" role="tablist" aria-label="Seções de gastos">
          {TABS.map((item) => {
            const Icon = item.icon
            const badge =
              item.value === 'categories'
                ? overBudgetCount || undefined
                : item.value === 'cards'
                  ? installmentGroups.length || undefined
                  : undefined
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={tab === item.value}
                className={`section-tab ${tab === item.value ? 'section-tab-active' : ''}`}
                onClick={() => setTab(item.value)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
                {badge ? <span className="section-tab-badge">{badge}</span> : null}
              </button>
            )
          })}
        </div>
        {tab === 'categories' ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<Pencil size={14} />}
            onClick={() => setBudgetOpen(true)}
          >
            Ajustar orçamentos
          </Button>
        ) : null}
        {tab === 'transactions' ? (
          <div className="section-tabs-actions">
            <Button
              variant="ghost"
              size="sm"
              icon={<Download size={14} />}
              onClick={() => {
                exportTransactionsCsv(data)
                notify('Lançamentos exportados em CSV.')
              }}
            >
              Exportar CSV
            </Button>
          </div>
        ) : null}
      </div>

      {tab === 'overview' ? (
        <>
          {topCategory && categoryBreakdown.length > 0 ? (
            <div className="insight-banner">
              <span className="insight-banner-icon">
                <ChartPie size={17} />
              </span>
              <p>
                <strong>{topCategory.name}</strong> concentra{' '}
                <strong>{formatPercent(topCategory.share, 0)}</strong> das despesas do período (
                {formatCurrency(topCategory.value)}).{' '}
                {overBudgetCount > 0
                  ? `${overBudgetCount} categoria${overBudgetCount > 1 ? 's estão' : ' está'} acima do orçamento mensal.`
                  : 'Seu orçamento mensal segue equilibrado.'}
              </p>
              <button type="button" className="text-link" onClick={() => setTab('categories')}>
                Ver orçamento <ArrowRight size={14} />
              </button>
            </div>
          ) : null}

          <section className="dashboard-grid">
            <ChartWidget widgetId="expenses-flow" className="span-7">
              {(setting) => (
                <FinancialChart
                  data={getMonthlyFlowData(data.transactions, setting.period)}
                  type={setting.type}
                  xKey="label"
                  stacked={setting.stacked}
                  series={[
                    { key: 'receitas', label: 'Receitas', color: EMERALD, kind: 'bar' },
                    { key: 'despesas', label: 'Despesas', color: RED, kind: 'bar' },
                    { key: 'saldo', label: 'Saldo', color: GOLD, kind: 'line' },
                  ]}
                  tableColumns={[
                    { key: 'label', label: 'Mês', align: 'left' },
                    {
                      key: 'receitas',
                      label: 'Receitas',
                      align: 'right',
                      format: (value) => formatCurrency(Number(value)),
                    },
                    {
                      key: 'despesas',
                      label: 'Despesas',
                      align: 'right',
                      format: (value) => formatCurrency(Number(value)),
                    },
                    {
                      key: 'saldo',
                      label: 'Saldo',
                      align: 'right',
                      format: (value) => formatCurrency(Number(value)),
                    },
                  ]}
                />
              )}
            </ChartWidget>

            <ChartWidget widgetId="expenses-categories" className="span-5">
              {(setting) => {
                const bounds = getPeriodBounds(
                  setting.period,
                  data.transactions.map((transaction) => transaction.date),
                )
                const rows = getCategoryBreakdown(
                  getTransactionsInBounds(data.transactions, bounds.start, bounds.end),
                  'despesa',
                )
                return (
                  <FinancialChart
                    data={rows}
                    type={setting.type}
                    xKey="name"
                    series={[{ key: 'value', label: 'Gastos', color: RED }]}
                    donut={{
                      nameKey: 'name',
                      valueKey: 'value',
                      colorKey: 'color',
                      centerLabel: 'Despesas',
                    }}
                    colorByCategory
                    horizontal={setting.type === 'bar'}
                    height={260}
                    tableColumns={[
                      { key: 'name', label: 'Categoria', align: 'left' },
                      {
                        key: 'value',
                        label: 'Valor',
                        align: 'right',
                        format: (value) => formatCurrency(Number(value)),
                      },
                      {
                        key: 'share',
                        label: 'Part.',
                        align: 'right',
                        format: (value) => formatPercent(Number(value), 1),
                      },
                    ]}
                  />
                )
              }}
            </ChartWidget>

            <ChartWidget widgetId="expenses-cumulative" className="span-7">
              {(setting) => (
                <FinancialChart
                  data={getMonthlyFlowData(data.transactions, setting.period)}
                  type={setting.type}
                  xKey="label"
                  series={[
                    { key: 'acumulado', label: 'Saldo acumulado', color: GOLD, kind: 'area' },
                    { key: 'saldo', label: 'Saldo do mês', color: CYAN, kind: 'line' },
                  ]}
                  tableColumns={[
                    { key: 'label', label: 'Mês', align: 'left' },
                    {
                      key: 'saldo',
                      label: 'Saldo do mês',
                      align: 'right',
                      format: (value) => formatCurrency(Number(value)),
                    },
                    {
                      key: 'acumulado',
                      label: 'Acumulado',
                      align: 'right',
                      format: (value) => formatCurrency(Number(value)),
                    },
                  ]}
                />
              )}
            </ChartWidget>

            <ChartWidget widgetId="expenses-payments" className="span-5">
              {(setting) => {
                const bounds = getPeriodBounds(
                  setting.period,
                  data.transactions.map((transaction) => transaction.date),
                )
                const rows = getPaymentBreakdown(
                  getTransactionsInBounds(data.transactions, bounds.start, bounds.end),
                )
                return (
                  <FinancialChart
                    data={rows}
                    type={setting.type}
                    xKey="name"
                    series={[{ key: 'value', label: 'Gastos', color: BLUE }]}
                    donut={{
                      nameKey: 'name',
                      valueKey: 'value',
                      colorKey: 'color',
                      centerLabel: 'Pagamentos',
                    }}
                    colorByCategory
                    horizontal={setting.type === 'bar'}
                    height={260}
                    tableColumns={[
                      { key: 'name', label: 'Forma', align: 'left' },
                      {
                        key: 'value',
                        label: 'Valor',
                        align: 'right',
                        format: (value) => formatCurrency(Number(value)),
                      },
                      {
                        key: 'share',
                        label: 'Part.',
                        align: 'right',
                        format: (value) => formatPercent(Number(value), 1),
                      },
                    ]}
                  />
                )
              }}
            </ChartWidget>
          </section>
        </>
      ) : null}

      {tab === 'categories' ? (
        <div className="categories-section">
          <div className="budget-overview panel">
            <div className="budget-overview-copy">
              <span className="eyebrow">Orçamento de {monthLabel(currentMonth, 'long')}</span>
              <h2>
                {formatCurrency(budgetSummary.totalSpent)}{' '}
                <span>de {formatCurrency(budgetSummary.totalBudget)}</span>
              </h2>
              <p>
                {budgetSummary.overCount > 0
                  ? `${budgetSummary.overCount} categoria${budgetSummary.overCount > 1 ? 's' : ''} ultrapassou o limite. Revise os gastos ou ajuste o orçamento.`
                  : 'Todas as categorias estão dentro do limite planejado para o mês.'}
              </p>
            </div>
            <div className="budget-overview-meter">
              <div className="budget-overview-value">
                <span>Utilizado</span>
                <strong
                  className={
                    budgetSummary.pct > 100 ? 'negative' : budgetSummary.pct >= 80 ? 'warning' : 'positive'
                  }
                >
                  {formatPercent(budgetSummary.pct, 0)}
                </strong>
              </div>
              <ProgressBar
                value={budgetSummary.pct}
                tone={
                  budgetSummary.pct > 100
                    ? 'negative'
                    : budgetSummary.pct >= 80
                      ? 'warning'
                      : 'positive'
                }
              />
              <div className="budget-overview-foot">
                <span>{budgetSummary.attentionCount} em atenção</span>
                <span>{budgetSummary.overCount} acima do limite</span>
              </div>
            </div>
          </div>

          <div className="category-budget-grid">
            {categoryRowsByBudget.map((row) => {
              const meta = getCategoryMeta(row.category, 'despesa')
              return (
                <article className="panel category-budget-card" key={row.category}>
                  <div className="category-budget-head">
                    <div className="category-budget-title">
                      <span
                        className="category-color-box"
                        style={{ backgroundColor: `color-mix(in srgb, ${row.color} 15%, transparent)`, color: row.color }}
                      >
                        {row.category.slice(0, 1)}
                      </span>
                      <div>
                        <strong>{row.category}</strong>
                        <span>{row.subcategories.length ? `${row.subcategories.length} subcategorias` : 'sem gastos'}</span>
                      </div>
                    </div>
                    {row.budget <= 0 ? (
                      <Badge tone="info" dot>
                        Sem limite
                      </Badge>
                    ) : row.status === 'over' ? (
                      <Badge tone="negative" dot>
                        Acima do limite
                      </Badge>
                    ) : row.status === 'attention' ? (
                      <Badge tone="warning" dot>
                        Em atenção
                      </Badge>
                    ) : (
                      <Badge tone="positive" dot>
                        No limite
                      </Badge>
                    )}
                  </div>
                  <div className="category-budget-values">
                    <strong>{formatCurrency(row.spent)}</strong>
                    <span>de {formatCurrency(row.budget)}</span>
                  </div>
                  <ProgressBar
                    value={row.pct}
                    tone={row.status === 'over' ? 'negative' : row.status === 'attention' ? 'warning' : 'positive'}
                    showOverflowMarker
                  />
                  <div className="category-budget-foot">
                    <span className={row.remaining < 0 ? 'negative' : ''}>
                      {row.remaining >= 0
                        ? `${formatCurrency(row.remaining)} disponíveis`
                        : `${formatCurrency(Math.abs(row.remaining))} acima`}
                    </span>
                    <span>{formatPercent(row.pct, 0)}</span>
                  </div>
                  <div className="category-subcategory-list">
                    {row.subcategories.length ? (
                      row.subcategories.map((sub) => (
                        <span key={sub.name}>
                          {sub.name}
                          <strong>{formatCurrency(sub.value)}</strong>
                        </span>
                      ))
                    ) : (
                      <span className="muted">Nenhum gasto registrado neste mês.</span>
                    )}
                  </div>
                  <button type="button" className="category-edit-budget" onClick={() => setBudgetOpen(true)}>
                    <Pencil size={12} /> Ajustar orçamento
                  </button>
                  <span className="category-meta-hidden">{meta.subcategories.length}</span>
                </article>
              )
            })}
          </div>

          <ChartWidget widgetId="expenses-budget" className="span-12">
            {(setting) => (
              <FinancialChart
                data={budgetChartData}
                type={setting.type}
                xKey="name"
                series={[
                  { key: 'orcado', label: 'Orçado', color: '#64748B', kind: 'bar' },
                  { key: 'realizado', label: 'Realizado', color: RED, kind: 'bar' },
                ]}
                height={300}
                tableColumns={[
                  { key: 'name', label: 'Categoria', align: 'left' },
                  {
                    key: 'orcado',
                    label: 'Orçado',
                    align: 'right',
                    format: (value) => formatCurrency(Number(value)),
                  },
                  {
                    key: 'realizado',
                    label: 'Realizado',
                    align: 'right',
                    format: (value) => formatCurrency(Number(value)),
                  },
                  {
                    key: 'diferenca',
                    label: 'Diferença',
                    align: 'right',
                    format: (value) =>
                      `${Number(value) > 0 ? '+' : ''}${formatCurrency(Number(value))}`,
                  },
                ]}
              />
            )}
          </ChartWidget>
        </div>
      ) : null}

      {tab === 'cards' ? (
        <div className="cards-section">
          <div className="credit-cards-grid">
            {cardInvoices.map((card) => {
              const usage = safeDivide(card.invoice.total, card.limit) * 100
              return (
                <article
                  className="credit-card-visual"
                  key={card.id}
                  style={{ '--card-accent': card.color } as CSSProperties}
                >
                  <div className="credit-card-top">
                    <span className="credit-card-brand">AURUM</span>
                    <Wifi size={18} className="credit-card-wifi" />
                  </div>
                  <div className="credit-card-chip" />
                  <div className="credit-card-number">•••• •••• •••• {card.last4}</div>
                  <div className="credit-card-bottom">
                    <div>
                      <span>Fatura atual</span>
                      <strong>{formatCurrency(card.invoice.total)}</strong>
                    </div>
                    <div>
                      <span>Vencimento</span>
                      <strong>{formatDate(card.due, 'dd MMM')}</strong>
                    </div>
                  </div>
                  <div className="credit-card-footer">
                    <span>{card.name}</span>
                    <span>{formatCurrency(card.limit, 'BRL', { compact: true })} limite</span>
                  </div>
                  <div className="credit-card-usage">
                    <ProgressBar
                      value={usage}
                      color="#FFFFFF"
                      tone="positive"
                    />
                  </div>
                </article>
              )
            })}
          </div>

          <div className="cards-content-grid">
            <article className="panel projected-invoices">
              <header className="panel-header">
                <div>
                  <span className="eyebrow">Projeção</span>
                  <h2>Faturas futuras</h2>
                  <p>Total consolidado dos cartões para os próximos meses.</p>
                </div>
                <Badge tone="info">4 meses</Badge>
              </header>
              <div className="invoice-month-list">
                {projectedInvoices.map((invoice) => (
                  <div className="invoice-month-row" key={invoice.month}>
                    <span className="invoice-month-label">{monthLabel(invoice.month)}</span>
                    <div className="invoice-month-bar">
                      <span
                        style={{
                          width: `${Math.max((invoice.total / maxProjected) * 100, invoice.total > 0 ? 3 : 0)}%`,
                        }}
                      />
                    </div>
                    <div className="invoice-month-values">
                      <strong>{formatCurrency(invoice.total)}</strong>
                      <span>{formatCurrency(invoice.pending)} pendente</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="invoice-total-summary">
                <span>Total projetado</span>
                <strong>{formatCurrency(sum(projectedInvoices.map((invoice) => invoice.total)))}</strong>
              </div>
            </article>

            <article className="panel installments-panel">
              <header className="panel-header">
                <div>
                  <span className="eyebrow">Parcelamentos</span>
                  <h2>Compras em andamento</h2>
                  <p>Parcelas futuras e compromissos já assumidos.</p>
                </div>
                <Badge tone="warning">{installmentGroups.length} compras</Badge>
              </header>
              {installmentGroups.length ? (
                <div className="installment-list">
                  {installmentGroups.map((group) => (
                    <div className="installment-row" key={group.purchaseId}>
                      <span className="installment-icon">
                        <CreditCard size={16} />
                      </span>
                      <div className="installment-copy">
                        <strong>{group.description}</strong>
                        <span>
                          {group.card} · parcela {group.next.installmentNumber}/{group.next.installmentTotal} ·{' '}
                          {formatDate(group.next.date, 'dd MMM')}
                        </span>
                      </div>
                      <div className="installment-values">
                        <strong>{formatCurrency(group.next.amount)}</strong>
                        <span>{group.count} restantes · {formatCurrency(group.total)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="panel-empty">
                  <CreditCard size={22} />
                  <strong>Nenhum parcelamento futuro</strong>
                  <span>Compras parceladas aparecerão aqui automaticamente.</span>
                </div>
              )}
            </article>
          </div>

          <article className="panel upcoming-installments-table">
            <header className="panel-header">
              <div>
                <span className="eyebrow">Agenda</span>
                <h2>Próximas parcelas</h2>
                <p>Detalhamento mês a mês das parcelas já lançadas.</p>
              </div>
            </header>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Compra</th>
                    <th>Cartão</th>
                    <th>Parcela</th>
                    <th>Vencimento</th>
                    <th className="align-right">Valor</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {futureInstallments.slice(0, 10).map((transaction) => (
                    <tr key={transaction.id}>
                      <td>
                        <div className="table-primary">{transaction.description}</div>
                        <span className="table-secondary">{transaction.category}</span>
                      </td>
                      <td>{transaction.card ?? '—'}</td>
                      <td>
                        {transaction.installmentNumber}/{transaction.installmentTotal}
                      </td>
                      <td>{formatDateShort(transaction.date)}</td>
                      <td className="align-right table-number">{formatCurrency(transaction.amount)}</td>
                      <td className="align-right">
                        <button
                          type="button"
                          className="table-edit-button"
                          onClick={() => onEditTransaction(transaction)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!futureInstallments.length ? (
                    <tr>
                      <td colSpan={6} className="table-empty-cell">
                        Nenhuma parcela futura registrada.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <ul className="installments-mobile-list">
              {futureInstallments.slice(0, 10).map((transaction) => (
                <li className="installment-mobile-item" key={transaction.id}>
                  <div className="installment-mobile-head">
                    <div className="installment-mobile-copy">
                      <strong>{transaction.description}</strong>
                      <span>
                        {transaction.category} · {transaction.card ?? 'Sem cartão'}
                      </span>
                    </div>
                    <span className="installment-mobile-amount">
                      {formatCurrency(transaction.amount)}
                    </span>
                  </div>
                  <div className="installment-mobile-foot">
                    <span>
                      Parcela {transaction.installmentNumber}/{transaction.installmentTotal}
                    </span>
                    <span>Vence {formatDateShort(transaction.date)}</span>
                    <button
                      type="button"
                      className="table-edit-button"
                      onClick={() => onEditTransaction(transaction)}
                      aria-label={`Editar ${transaction.description}`}
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                </li>
              ))}
              {!futureInstallments.length ? (
                <li className="installment-mobile-empty">
                  Nenhuma parcela futura registrada.
                </li>
              ) : null}
            </ul>
          </article>
        </div>
      ) : null}

      {tab === 'transactions' ? (
        <article className="panel transactions-panel">
          <div className="transactions-toolbar">
            <div className="search-field">
              <Search size={16} />
              <input
                type="search"
                placeholder="Buscar descrição, categoria ou observação..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Buscar lançamentos"
              />
            </div>
            <div className="transactions-filters">
              <Select
                aria-label="Filtrar por tipo"
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as typeof typeFilter)
                }
              >
                <option value="all">Todos os tipos</option>
                <option value="receita">Receitas</option>
                <option value="despesa">Despesas</option>
              </Select>
              <Select
                aria-label="Filtrar por categoria"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="all">Todas as categorias</option>
                {categories.map((category) => (
                  <option value={category} key={category}>
                    {category}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filtrar por status"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as typeof statusFilter)
                }
              >
                <option value="all">Todos os status</option>
                <option value="pago">Pago / recebido</option>
                <option value="pendente">Pendente</option>
              </Select>
              <Select
                aria-label="Filtrar por forma de pagamento"
                value={methodFilter}
                onChange={(event) => setMethodFilter(event.target.value)}
              >
                <option value="all">Todas as formas</option>
                {PAYMENT_METHODS.map((method) => (
                  <option value={method.value} key={method.value}>
                    {method.label}
                  </option>
                ))}
              </Select>
              {activeFilterCount > 0 || search ? (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Limpar filtros
                </Button>
              ) : null}
            </div>
          </div>

          <div className="transactions-summary">
            <span>
              <strong>{filteredTransactions.length}</strong> lançamentos encontrados
            </span>
            <span>
              Receitas{' '}
              <strong className="positive">
                {formatCurrency(
                  sum(
                    filteredTransactions
                      .filter((transaction) => transaction.type === 'receita')
                      .map((transaction) => transaction.amount),
                  ),
                )}
              </strong>
            </span>
            <span>
              Despesas{' '}
              <strong className="negative">
                {formatCurrency(
                  sum(
                    filteredTransactions
                      .filter((transaction) => transaction.type === 'despesa')
                      .map((transaction) => transaction.amount),
                  ),
                )}
              </strong>
            </span>
          </div>

          <div className="table-wrap">
            <table className="data-table transactions-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Forma</th>
                  <th>Status</th>
                  <th className="align-right">Valor</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {visibleTransactions.map((transaction) => {
                  const category = getCategoryMeta(transaction.category, transaction.type)
                  const method = getPaymentMethod(transaction.paymentMethod)
                  return (
                    <tr key={transaction.id}>
                      <td className="table-date">{formatDateShort(transaction.date)}</td>
                      <td>
                        <div className="transaction-table-title">
                          <span
                            className={`transaction-dot ${
                              transaction.type === 'receita' ? 'transaction-dot-income' : 'transaction-dot-expense'
                            }`}
                          />
                          <div>
                            <div className="table-primary">{transaction.description}</div>
                            <span className="table-secondary">
                              {transaction.subcategory || 'Sem subcategoria'}
                              {transaction.installmentNumber
                                ? ` · parcela ${transaction.installmentNumber}/${transaction.installmentTotal}`
                                : transaction.recurrence === 'fixo'
                                  ? ' · recorrente'
                                  : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="table-category">
                          <span style={{ backgroundColor: category.color }} />
                          {transaction.category}
                        </span>
                      </td>
                      <td>{method.short}</td>
                      <td>
                        <StatusBadge status={transaction.status} />
                      </td>
                      <td
                        className={`align-right table-number ${
                          transaction.type === 'receita' ? 'positive' : 'negative'
                        }`}
                      >
                        {transaction.type === 'receita' ? '+' : '−'}{' '}
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td className="align-right">
                        <ActionMenu items={buildTransactionActions(transaction)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {!visibleTransactions.length ? (
              <div className="panel-empty">
                <ReceiptText size={22} />
                <strong>Nenhum lançamento encontrado</strong>
                <span>Ajuste os filtros ou registre uma nova movimentação.</span>
                <Button variant="primary" size="sm" onClick={onNewTransaction}>
                  Novo lançamento
                </Button>
              </div>
            ) : null}
          </div>

          <ul className="tx-mobile-list">
            {visibleTransactions.map((transaction) => {
              const category = getCategoryMeta(transaction.category, transaction.type)
              const method = getPaymentMethod(transaction.paymentMethod)
              return (
                <li className="tx-mobile-item" key={transaction.id}>
                  <div className="tx-mobile-head">
                    <span
                      className={`transaction-dot ${
                        transaction.type === 'receita'
                          ? 'transaction-dot-income'
                          : 'transaction-dot-expense'
                      }`}
                    />
                    <div className="tx-mobile-copy">
                      <strong>{transaction.description}</strong>
                      <span>
                        {transaction.subcategory || 'Sem subcategoria'}
                        {transaction.installmentNumber
                          ? ` · parcela ${transaction.installmentNumber}/${transaction.installmentTotal}`
                          : transaction.recurrence === 'fixo'
                            ? ' · recorrente'
                            : ''}
                      </span>
                    </div>
                    <span
                      className={`tx-mobile-amount ${
                        transaction.type === 'receita' ? 'positive' : 'negative'
                      }`}
                    >
                      {transaction.type === 'receita' ? '+' : '−'}{' '}
                      {formatCurrency(transaction.amount)}
                    </span>
                  </div>
                  <div className="tx-mobile-meta">
                    <span className="tx-mobile-date">{formatDateShort(transaction.date)}</span>
                    <span className="table-category">
                      <span style={{ backgroundColor: category.color }} />
                      {transaction.category}
                    </span>
                    <span>{method.short}</span>
                    <StatusBadge status={transaction.status} />
                    <span className="tx-mobile-actions">
                      <ActionMenu items={buildTransactionActions(transaction)} />
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>

          <footer className="table-footer">
            <span>
              Exibindo {visibleTransactions.length} de {filteredTransactions.length} lançamentos
            </span>
            <div className="pagination">
              <button
                type="button"
                className="pagination-btn"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label="Página anterior"
              >
                <ChevronLeft size={15} />
              </button>
              <span>
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                className="pagination-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                aria-label="Próxima página"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </footer>
        </article>
      ) : null}

      <BudgetModal open={budgetOpen} onClose={() => setBudgetOpen(false)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir lançamento?"
        description={
          deleteTarget
            ? `"${deleteTarget.description}" de ${formatCurrency(deleteTarget.amount)} será removido definitivamente.`
            : ''
        }
        confirmLabel="Excluir lançamento"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          dispatch({ type: 'DELETE_TRANSACTION', id: deleteTarget.id })
          notify('Lançamento excluído.', 'info')
        }}
      />
    </div>
  )
}
