import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  PiggyBank,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Target,
  Wallet,
} from 'lucide-react'
import { ChartWidget } from '../components/charts/ChartWidget'
import { FinancialChart } from '../components/charts/FinancialChart'
import { Button } from '../components/ui/Button'
import { KpiCard } from '../components/ui/KpiCard'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Select } from '../components/ui/Field'
import { StatusBadge } from '../components/ui/Badges'
import { EXPENSE_CATEGORIES, PERIODS, getCategoryMeta } from '../config'
import { useFinance } from '../context/FinanceContext'
import { getPeriodBounds, getPreviousPeriodBounds, formatDate, monthLabel } from '../lib/dates'
import {
  getBudgetProgress,
  getBudgetSummary,
  getCategoryBreakdown,
  getExpenseAverage,
  getInvestmentAllocation,
  getMonthlyFlowData,
  getPeriodStats,
  getPeriodStatsForRange,
  getPortfolioHistorySeries,
  getRecentTransactions,
  getTransactionsInBounds,
  getWealthSeries,
  getAvailableCash,
  getCashAtDate,
  safeDivide,
} from '../lib/finance'
import { formatCurrency, formatPercent } from '../lib/format'
import type { PageKey, PeriodKey, Transaction } from '../types'

interface OverviewPageProps {
  onCustomize: () => void
  onNewTransaction: () => void
  onEditTransaction: (transaction: Transaction) => void
  onNavigate: (page: PageKey) => void
}

const EMERALD = '#10B981'
const RED = '#EF4444'
const GOLD = '#F59E0B'
const BLUE = '#3B82F6'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

function percentChange(current: number, previous: number): number | null {
  if (!previous) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

export function OverviewPage({
  onCustomize,
  onNewTransaction,
  onEditTransaction,
  onNavigate,
}: OverviewPageProps) {
  const { data, portfolio, netWorth, availableCash, savingsTotal } = useFinance()
  const [period, setPeriod] = useState<PeriodKey>('1m')

  const stats = useMemo(
    () => getPeriodStatsForRange(data.transactions, period),
    [data.transactions, period],
  )
  const monthlyFlow = useMemo(() => getMonthlyFlowData(data.transactions, '6m'), [data.transactions])
  const wealthSeries = useMemo(() => getWealthSeries(data), [data])
  const currentMonthBudget = useMemo(
    () =>
      getBudgetProgress(
        data.transactions,
        data.budgets,
        new Date().toISOString().slice(0, 7),
      ),
    [data.transactions, data.budgets],
  )
  const budgetSummary = getBudgetSummary(currentMonthBudget)
  const recentTransactions = getRecentTransactions(data.transactions, 6)
  const averageExpense = getExpenseAverage(data.transactions, 3)
  const reserveTarget = averageExpense * 6
  const reservePct = safeDivide(availableCash, reserveTarget) * 100
  const reserveMonths = safeDivide(availableCash, averageExpense)
  const freeCash = Math.max(0, availableCash - savingsTotal)

  const incomeChange = percentChange(stats.current.income, stats.previous.income)
  const expenseChange = percentChange(stats.current.expense, stats.previous.expense)
  const savingsChange = stats.current.savingsRate - stats.previous.savingsRate

  const previousMonthDate = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
  const previousMonthKey = `${previousMonthDate.getFullYear()}-${String(
    previousMonthDate.getMonth() + 1,
  ).padStart(2, '0')}`
  const previousHistoryPoint = data.portfolioHistory.find(
    (point) => point.month === previousMonthKey,
  )
  const previousNetWorth = previousHistoryPoint
    ? previousHistoryPoint.value +
      getCashAtDate(
        data.transactions,
        data.settings.initialCash,
        new Date(previousMonthDate.getFullYear(), previousMonthDate.getMonth() + 1, 0),
      )
    : netWorth
  const netWorthChange = percentChange(netWorth, previousNetWorth)

  const sparkIncome = monthlyFlow.map((row) => row.receitas)
  const sparkExpense = monthlyFlow.map((row) => row.despesas)
  const sparkSavings = monthlyFlow.map((row) =>
    row.receitas > 0 ? ((row.receitas - row.despesas) / row.receitas) * 100 : 0,
  )
  const sparkWealth = wealthSeries.slice(-7).map((row) => row.patrimonio)
  const sparkInvested = data.portfolioHistory.slice(-7).map((point) => point.value)

  const periodTransactions = useMemo(() => {
    const bounds = getPeriodBounds(
      period,
      data.transactions.map((transaction) => transaction.date),
    )
    return getTransactionsInBounds(data.transactions, bounds.start, bounds.end)
  }, [data.transactions, period])

  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(periodTransactions, 'despesa'),
    [periodTransactions],
  )

  const filteredWealth = (widgetPeriod: PeriodKey) => {
    const bounds = getPeriodBounds(
      widgetPeriod,
      wealthSeries.map((point) => `${point.month}-01`),
    )
    return wealthSeries.filter((point) => {
      const month = new Date(`${point.month}-01T12:00:00`)
      return month >= bounds.start && month <= bounds.end
    })
  }

  const periodLabel =
    period === 'all'
      ? 'todo o histórico'
      : period === '1m'
        ? 'neste mês'
        : `nos últimos ${Number.parseInt(period, 10)} meses`

  return (
    <div className="page overview-page">
      <PageHeader
        kicker="Painel patrimonial"
        title={`${greeting()}, ${data.settings.userName.split(' ')[0]}.`}
        subtitle="Uma leitura clara do seu patrimônio, fluxo de caixa e da evolução da carteira."
        meta={
          <span className="page-meta-chip">
            <span className="live-dot" />
            Atualização instantânea · dados locais
          </span>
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

      <section className="kpi-grid" aria-label="Indicadores principais">
        <KpiCard
          label="Patrimônio líquido"
          value={formatCurrency(netWorth)}
          icon={Wallet}
          accent={GOLD}
          valueTone="gold"
          delta={
            netWorthChange === null
              ? undefined
              : {
                  label: formatPercent(netWorthChange, 1, true),
                  tone: netWorthChange >= 0 ? 'positive' : 'negative',
                }
          }
          footnote="vs. mês anterior"
          sparkData={sparkWealth}
        />
        <KpiCard
          label="Receitas"
          value={formatCurrency(stats.current.income)}
          icon={ArrowDownLeft}
          accent={EMERALD}
          delta={
            incomeChange === null
              ? undefined
              : {
                  label: formatPercent(incomeChange, 1, true),
                  tone: incomeChange >= 0 ? 'positive' : 'negative',
                }
          }
          footnote={period === 'all' ? 'histórico completo' : `vs. período anterior · ${periodLabel}`}
          sparkData={sparkIncome}
        />
        <KpiCard
          label="Despesas"
          value={formatCurrency(stats.current.expense)}
          icon={ArrowUpRight}
          accent={RED}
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
              ? `${formatCurrency(stats.current.pendingExpense)} ainda pendente`
              : 'todas as despesas pagas'
          }
          sparkData={sparkExpense}
        />
        <KpiCard
          label="Taxa de poupança"
          value={formatPercent(stats.current.savingsRate, 1)}
          icon={PiggyBank}
          accent="#06B6D4"
          delta={
            period === 'all'
              ? undefined
              : {
                  label: `${savingsChange >= 0 ? '+' : ''}${savingsChange.toFixed(1).replace('.', ',')} p.p.`,
                  tone: savingsChange >= 0 ? 'positive' : 'negative',
                }
          }
          footnote={
            savingsTotal > 0
              ? `${formatCurrency(savingsTotal)} guardados em metas`
              : `saldo de ${formatCurrency(stats.current.balance)} no período`
          }
          sparkData={sparkSavings}
        />
        <KpiCard
          label="Total investido"
          value={formatCurrency(portfolio.current)}
          icon={ChartNoAxesCombined}
          accent={BLUE}
          delta={{
            label: formatPercent(portfolio.profitPct, 1, true),
            tone: portfolio.profit >= 0 ? 'positive' : 'negative',
          }}
          footnote={`${formatCurrency(portfolio.profit)} de resultado · ${data.investments.length} ativos`}
          sparkData={sparkInvested}
        />
      </section>

      <section className="dashboard-grid">
        <ChartWidget widgetId="overview-flow" className="span-8">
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

        <ChartWidget widgetId="overview-allocation" className="span-4">
          {(setting) => {
            const allocation = getInvestmentAllocation(data.investments, data.settings.usdRate)
            return (
              <FinancialChart
                data={allocation}
                type={setting.type}
                xKey="name"
                series={[{ key: 'value', label: 'Valor atual', color: GOLD }]}
                donut={{
                  nameKey: 'name',
                  valueKey: 'value',
                  colorKey: 'color',
                  centerLabel: 'Carteira',
                }}
                colorByCategory
                horizontal={setting.type === 'bar'}
                height={250}
                tableColumns={[
                  { key: 'name', label: 'Classe', align: 'left' },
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
                emptyTitle="Carteira ainda vazia"
                emptyDescription="Adicione seu primeiro ativo na aba Investimentos."
              />
            )
          }}
        </ChartWidget>

        <ChartWidget widgetId="overview-wealth" className="span-7">
          {(setting) => (
            <FinancialChart
              data={filteredWealth(setting.period)}
              type={setting.type}
              xKey="label"
              series={[
                { key: 'patrimonio', label: 'Patrimônio total', color: GOLD, kind: 'area' },
                { key: 'investimentos', label: 'Investimentos', color: BLUE, kind: 'line' },
              ]}
              tableColumns={[
                { key: 'label', label: 'Mês', align: 'left' },
                {
                  key: 'patrimonio',
                  label: 'Patrimônio',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
                {
                  key: 'investimentos',
                  label: 'Investimentos',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
                {
                  key: 'caixa',
                  label: 'Caixa',
                  align: 'right',
                  format: (value) => formatCurrency(Number(value)),
                },
              ]}
            />
          )}
        </ChartWidget>

        <ChartWidget widgetId="overview-categories" className="span-5">
          {(setting) => {
            const rows = getCategoryBreakdown(
              getTransactionsInBounds(
                data.transactions,
                getPeriodBounds(
                  setting.period,
                  data.transactions.map((transaction) => transaction.date),
                ).start,
                getPeriodBounds(
                  setting.period,
                  data.transactions.map((transaction) => transaction.date),
                ).end,
              ),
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
                height={250}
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
                emptyTitle="Sem despesas no período"
              />
            )
          }}
        </ChartWidget>
      </section>

      <section className="dashboard-bottom">
        <article className="panel recent-panel">
          <header className="panel-header">
            <div>
              <span className="eyebrow">Movimentações</span>
              <h2>Atividade recente</h2>
              <p>Últimos lançamentos registrados no seu fluxo de caixa.</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              iconRight={<ArrowRight size={14} />}
              onClick={() => onNavigate('expenses')}
            >
              Ver extrato
            </Button>
          </header>
          {recentTransactions.length ? (
            <div className="transaction-list">
              {recentTransactions.map((transaction) => {
                const category = getCategoryMeta(transaction.category, transaction.type)
                return (
                  <button
                    type="button"
                    className="transaction-row"
                    key={transaction.id}
                    onClick={() => onEditTransaction(transaction)}
                  >
                    <span
                      className={`transaction-icon ${
                        transaction.type === 'receita' ? 'transaction-icon-income' : 'transaction-icon-expense'
                      }`}
                    >
                      {transaction.type === 'receita' ? (
                        <ArrowDownLeft size={16} />
                      ) : (
                        <ArrowUpRight size={16} />
                      )}
                    </span>
                    <span className="transaction-copy">
                      <strong>{transaction.description}</strong>
                      <span>
                        {transaction.category} · {formatDate(transaction.date, 'dd MMM')}
                        {transaction.installmentNumber
                          ? ` · ${transaction.installmentNumber}/${transaction.installmentTotal}`
                          : ''}
                      </span>
                    </span>
                    <span
                      className="transaction-category-dot"
                      style={{ backgroundColor: category.color }}
                      title={transaction.category}
                    />
                    <span
                      className={`transaction-amount ${
                        transaction.type === 'receita' ? 'positive' : 'negative'
                      }`}
                    >
                      {transaction.type === 'receita' ? '+' : '−'}{' '}
                      {formatCurrency(transaction.amount)}
                    </span>
                    <StatusBadge status={transaction.status} />
                    <ChevronRight size={15} className="transaction-chevron" />
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="panel-empty">
              <ReceiptText size={22} />
              <strong>Nenhum lançamento ainda</strong>
              <span>Registre sua primeira receita ou despesa para começar.</span>
              <Button variant="primary" size="sm" onClick={onNewTransaction}>
                Adicionar lançamento
              </Button>
            </div>
          )}
        </article>

        <div className="insight-stack">
          <article className="panel insight-card reserve-card">
            <div className="insight-head">
              <div>
                <span className="eyebrow">Proteção</span>
                <h2>Reserva de emergência</h2>
              </div>
              <span className="insight-icon insight-icon-gold">
                <Target size={17} />
              </span>
            </div>
            <div className="reserve-values">
              <strong>{formatCurrency(availableCash)}</strong>
              <span>meta de {formatCurrency(reserveTarget)}</span>
            </div>
            {savingsTotal > 0 ? (
              <div className="reserve-split">
                <span>
                  <PiggyBank size={12} /> {formatCurrency(savingsTotal)} em metas
                </span>
                <span>{formatCurrency(freeCash)} de caixa livre</span>
              </div>
            ) : null}
            <ProgressBar value={reservePct} color={GOLD} tone="warning" />
            <div className="reserve-meta">
              <span>{formatPercent(reservePct, 0)} da meta</span>
              <span>{reserveMonths.toFixed(1).replace('.', ',')} meses de proteção</span>
            </div>
            <p className="insight-note">
              Cálculo baseado em 6 meses da sua despesa média recente de{' '}
              {formatCurrency(averageExpense)}.
            </p>
            <Button
              variant="ghost"
              size="sm"
              iconRight={<ArrowRight size={13} />}
              onClick={() => onNavigate('savings')}
            >
              Ver poupança
            </Button>
          </article>

          <article className="panel insight-card">
            <div className="insight-head">
              <div>
                <span className="eyebrow">Orçamento</span>
                <h2>{monthLabel(new Date().toISOString().slice(0, 7), 'long')}</h2>
              </div>
              <span className="insight-icon insight-icon-cyan">
                <ReceiptText size={17} />
              </span>
            </div>
            <div className="budget-insight-total">
              <div>
                <strong>{formatCurrency(budgetSummary.totalSpent)}</strong>
                <span>de {formatCurrency(budgetSummary.totalBudget)}</span>
              </div>
              <span className={budgetSummary.pct > 100 ? 'negative' : 'positive'}>
                {formatPercent(budgetSummary.pct, 0)}
              </span>
            </div>
            <ProgressBar
              value={budgetSummary.pct}
              tone={budgetSummary.pct > 100 ? 'negative' : budgetSummary.pct >= 80 ? 'warning' : 'positive'}
            />
            <div className="mini-budget-list">
              {currentMonthBudget.slice(0, 3).map((row) => (
                <div className="mini-budget-row" key={row.category}>
                  <span className="mini-budget-dot" style={{ backgroundColor: row.color }} />
                  <span className="mini-budget-name">{row.category}</span>
                  <div className="mini-budget-bar">
                    <span
                      style={{
                        width: `${Math.min(row.pct, 100)}%`,
                        backgroundColor: row.pct > 100 ? RED : row.pct >= 80 ? GOLD : row.color,
                      }}
                    />
                  </div>
                  <span className="mini-budget-pct">{formatPercent(row.pct, 0)}</span>
                </div>
              ))}
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('expenses')}>
              Revisar orçamento <ArrowRight size={14} />
            </button>
          </article>
        </div>
      </section>
    </div>
  )
}
