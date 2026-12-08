import { endOfMonth, parseISO, startOfMonth } from 'date-fns'
import {
  EXPENSE_CATEGORIES,
  INVESTMENT_CLASSES,
  PAYMENT_METHODS,
  getCategoryMeta,
  getInvestmentClass,
} from '../config'
import type {
  FinanceData,
  HistoryPoint,
  Investment,
  InvestmentClass,
  InvestmentMovement,
  PaymentMethod,
  PeriodKey,
  Transaction,
} from '../types'
import {
  getMonthKeys,
  getPeriodBounds,
  getPreviousPeriodBounds,
  isDateInRange,
  monthLabel,
  monthLabelWithYear,
  toDate,
} from './dates'
import { formatCurrency, formatPercent } from './format'

export const uid = (prefix = 'id'): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export const clamp = (value: number, min = 0, max = Number.POSITIVE_INFINITY): number =>
  Math.min(Math.max(value, min), max)

export const sum = (values: number[]): number =>
  values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0)

export const safeDivide = (numerator: number, denominator: number): number =>
  denominator === 0 ? 0 : numerator / denominator

export const isVariableIncome = (investment: Investment): boolean =>
  investment.class === 'acoes' || investment.class === 'fiis' || investment.class === 'cripto'

export interface InvestmentMetrics {
  invested: number
  current: number
  profit: number
  profitPct: number
  investedUsd: number
  currentUsd: number
  profitUsd: number
  quantityLabel: string
  detail: string
}

export function getInvestmentMetrics(investment: Investment, usdRate: number): InvestmentMetrics {
  let invested = 0
  let current = 0
  let investedUsd = 0
  let currentUsd = 0
  let quantityLabel = ''
  let detail = ''

  if (investment.class === 'renda-fixa' || investment.class === 'lca' || investment.class === 'lci') {
    invested = investment.investedAmount ?? 0
    current = investment.currentValue ?? 0
    detail = [investment.institution, investment.liquidity].filter(Boolean).join(' · ')
  } else if (investment.class === 'acoes' || investment.class === 'fiis') {
    const quantity = investment.quantity ?? 0
    invested = quantity * (investment.averagePrice ?? 0)
    current = quantity * (investment.currentPrice ?? 0)
    quantityLabel =
      investment.class === 'fiis'
        ? `${formatNumberQty(quantity)} cotas`
        : `${formatNumberQty(quantity)} ações`
    detail =
      investment.class === 'fiis'
        ? `${investment.segment ?? 'FII'} · ${quantityLabel}`
        : `${investment.sector ?? 'Ações'} · ${quantityLabel}`
  } else {
    const quantity = investment.quantity ?? 0
    investedUsd = quantity * (investment.averagePriceUsd ?? 0)
    currentUsd = quantity * (investment.currentPriceUsd ?? 0)
    invested = investedUsd * usdRate
    current = currentUsd * usdRate
    quantityLabel = `${formatNumberQty(quantity)} ${investment.ticker}`
    detail = `${quantityLabel} · ${investment.custody === 'wallet' ? 'Carteira própria' : 'Exchange'}`
  }

  const profit = current - invested
  const profitUsd = currentUsd - investedUsd
  return {
    invested,
    current,
    profit,
    profitPct: invested > 0 ? (profit / invested) * 100 : 0,
    investedUsd,
    currentUsd,
    profitUsd,
    quantityLabel,
    detail,
  }
}

function formatNumberQty(value: number): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6 }).format(value)
}

export function getProventosForInvestment(
  investmentId: string,
  movements: InvestmentMovement[],
): number {
  return sum(
    movements
      .filter((movement) => movement.investmentId === investmentId && movement.type === 'provento')
      .map((movement) => movement.amount),
  )
}

export function getProventosForPeriod(
  movements: InvestmentMovement[],
  start: Date,
  end: Date,
): number {
  return sum(
    movements
      .filter((movement) => movement.type === 'provento' && isDateInRange(movement.date, start, end))
      .map((movement) => movement.amount),
  )
}

export interface PortfolioTotals {
  invested: number
  current: number
  profit: number
  profitPct: number
  provents: number
  totalReturn: number
  totalReturnPct: number
  investedUsd: number
  currentUsd: number
}

export function getPortfolioTotals(
  investments: Investment[],
  movements: InvestmentMovement[],
  usdRate: number,
): PortfolioTotals {
  const metrics = investments.map((investment) => getInvestmentMetrics(investment, usdRate))
  const invested = sum(metrics.map((metric) => metric.invested))
  const current = sum(metrics.map((metric) => metric.current))
  const profit = current - invested
  const provents = sum(
    movements.filter((movement) => movement.type === 'provento').map((movement) => movement.amount),
  )
  return {
    invested,
    current,
    profit,
    profitPct: safeDivide(profit, invested) * 100,
    provents,
    totalReturn: profit + provents,
    totalReturnPct: safeDivide(profit + provents, invested) * 100,
    investedUsd: sum(metrics.map((metric) => metric.investedUsd)),
    currentUsd: sum(metrics.map((metric) => metric.currentUsd)),
  }
}

export function getAvailableCash(data: FinanceData): number {
  const today = new Date()
  const settled = data.transactions.filter((transaction) => {
    const date = toDate(transaction.date)
    return transaction.status === 'pago' && date <= today
  })
  return data.settings.initialCash + sum(settled.map(getSignedAmount))
}

export function getSignedAmount(transaction: Transaction): number {
  return transaction.type === 'receita' ? transaction.amount : -transaction.amount
}

export function getCashAtDate(
  transactions: Transaction[],
  initialCash: number,
  endDate: Date,
): number {
  const settled = transactions.filter((transaction) => {
    const date = toDate(transaction.date)
    return transaction.status === 'pago' && date <= endDate
  })
  return initialCash + sum(settled.map(getSignedAmount))
}

export function getNetWorth(data: FinanceData): number {
  const portfolio = getPortfolioTotals(data.investments, data.movements, data.settings.usdRate)
  return portfolio.current + getAvailableCash(data)
}

export function getWealthSeries(data: FinanceData): Array<{
  month: string
  label: string
  patrimonio: number
  investimentos: number
  caixa: number
}> {
  return data.portfolioHistory.map((point) => {
    const end = endOfMonth(parseISO(`${point.month}-01`))
    const cash = getCashAtDate(data.transactions, data.settings.initialCash, end)
    return {
      month: point.month,
      label: monthLabel(point.month),
      patrimonio: point.value + cash,
      investimentos: point.value,
      caixa: cash,
    }
  })
}

export function getPortfolioHistorySeries(
  history: HistoryPoint[],
  period: PeriodKey = '12m',
): Array<{ month: string; label: string; aportado: number; patrimonio: number; ganho: number }> {
  const bounds = getPeriodBounds(
    period,
    history.map((point) => `${point.month}-01`),
  )
  const startMonth = startOfMonth(bounds.start)
  const endMonth = endOfMonth(bounds.end)
  return history
    .filter((point) => {
      const date = parseISO(`${point.month}-01`)
      return date >= startMonth && date <= endMonth
    })
    .map((point) => ({
      month: point.month,
      label: monthLabel(point.month),
      aportado: point.invested,
      patrimonio: point.value,
      ganho: point.value - point.invested,
    }))
}

export function getTransactionsInPeriod(
  transactions: Transaction[],
  period: PeriodKey,
): Transaction[] {
  const bounds = getPeriodBounds(
    period,
    transactions.map((transaction) => transaction.date),
  )
  return transactions.filter((transaction) =>
    isDateInRange(transaction.date, bounds.start, bounds.end),
  )
}

export function getTransactionsInBounds(
  transactions: Transaction[],
  start: Date,
  end: Date,
): Transaction[] {
  return transactions.filter((transaction) => isDateInRange(transaction.date, start, end))
}

export interface PeriodStats {
  income: number
  expense: number
  balance: number
  savingsRate: number
  count: number
  pendingIncome: number
  pendingExpense: number
}

export function getPeriodStats(transactions: Transaction[]): PeriodStats {
  const incomeTransactions = transactions.filter((transaction) => transaction.type === 'receita')
  const expenseTransactions = transactions.filter((transaction) => transaction.type === 'despesa')
  const income = sum(incomeTransactions.map((transaction) => transaction.amount))
  const expense = sum(expenseTransactions.map((transaction) => transaction.amount))
  return {
    income,
    expense,
    balance: income - expense,
    savingsRate: income > 0 ? ((income - expense) / income) * 100 : 0,
    count: transactions.length,
    pendingIncome: sum(
      incomeTransactions
        .filter((transaction) => transaction.status === 'pendente')
        .map((transaction) => transaction.amount),
    ),
    pendingExpense: sum(
      expenseTransactions
        .filter((transaction) => transaction.status === 'pendente')
        .map((transaction) => transaction.amount),
    ),
  }
}

export function getPeriodStatsForRange(
  transactions: Transaction[],
  period: PeriodKey,
): { current: PeriodStats; previous: PeriodStats } {
  const allDates = transactions.map((transaction) => transaction.date)
  const bounds = getPeriodBounds(period, allDates)
  const previousBounds = getPreviousPeriodBounds(period, allDates)
  return {
    current: getPeriodStats(getTransactionsInBounds(transactions, bounds.start, bounds.end)),
    previous: getPeriodStats(
      getTransactionsInBounds(transactions, previousBounds.start, previousBounds.end),
    ),
  }
}

export function getMonthlyFlowData(
  transactions: Transaction[],
  period: PeriodKey,
): Array<{
  month: string
  label: string
  receitas: number
  despesas: number
  saldo: number
  acumulado: number
}> {
  const bounds = getPeriodBounds(period, transactions.map((transaction) => transaction.date))
  const keys = getMonthKeys(bounds.start, bounds.end)
  let cumulative = 0
  return keys.map((key) => {
    const monthTransactions = transactions.filter((transaction) =>
      transaction.date.startsWith(key),
    )
    const income = sum(
      monthTransactions
        .filter((transaction) => transaction.type === 'receita')
        .map((transaction) => transaction.amount),
    )
    const expense = sum(
      monthTransactions
        .filter((transaction) => transaction.type === 'despesa')
        .map((transaction) => transaction.amount),
    )
    const balance = income - expense
    cumulative += balance
    return {
      month: key,
      label: monthLabel(key),
      receitas: income,
      despesas: expense,
      saldo: balance,
      acumulado: cumulative,
    }
  })
}

export interface CategoryBreakdown {
  name: string
  value: number
  color: string
  count: number
  share: number
}

export function getCategoryBreakdown(
  transactions: Transaction[],
  type: 'receita' | 'despesa' = 'despesa',
): CategoryBreakdown[] {
  const filtered = transactions.filter((transaction) => transaction.type === type)
  const total = sum(filtered.map((transaction) => transaction.amount))
  const grouped = new Map<string, { value: number; count: number }>()
  filtered.forEach((transaction) => {
    const existing = grouped.get(transaction.category) ?? { value: 0, count: 0 }
    grouped.set(transaction.category, {
      value: existing.value + transaction.amount,
      count: existing.count + 1,
    })
  })
  return Array.from(grouped.entries())
    .map(([name, data]) => ({
      name,
      value: data.value,
      count: data.count,
      color: getCategoryMeta(name, type).color,
      share: safeDivide(data.value, total) * 100,
    }))
    .sort((a, b) => b.value - a.value)
}

export function getPaymentBreakdown(transactions: Transaction[]): Array<{
  method: PaymentMethod
  name: string
  value: number
  color: string
  count: number
  share: number
}> {
  const expenses = transactions.filter((transaction) => transaction.type === 'despesa')
  const total = sum(expenses.map((transaction) => transaction.amount))
  return PAYMENT_METHODS.map((method) => {
    const matching = expenses.filter((transaction) => transaction.paymentMethod === method.value)
    const value = sum(matching.map((transaction) => transaction.amount))
    return {
      method: method.value,
      name: method.label,
      value,
      color: method.color,
      count: matching.length,
      share: safeDivide(value, total) * 100,
    }
  })
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value)
}

export interface BudgetProgressRow {
  category: string
  color: string
  budget: number
  spent: number
  remaining: number
  pct: number
  status: 'ok' | 'attention' | 'over'
  subcategories: Array<{ name: string; value: number }>
}

export function getBudgetProgress(
  transactions: Transaction[],
  budgets: Record<string, number>,
  month: string,
): BudgetProgressRow[] {
  const monthExpenses = transactions.filter(
    (transaction) =>
      transaction.type === 'despesa' &&
      transaction.date.startsWith(month),
  )
  return EXPENSE_CATEGORIES.map<BudgetProgressRow>((category) => {
    const budget = budgets[category.name] ?? 0
    const categoryTransactions = monthExpenses.filter(
      (transaction) => transaction.category === category.name,
    )
    const spent = sum(categoryTransactions.map((transaction) => transaction.amount))
    const pct = budget > 0 ? (spent / budget) * 100 : 0
    const subcategoryMap = new Map<string, number>()
    categoryTransactions.forEach((transaction) => {
      const key = transaction.subcategory || 'Outros'
      subcategoryMap.set(key, (subcategoryMap.get(key) ?? 0) + transaction.amount)
    })
    return {
      category: category.name,
      color: category.color,
      budget,
      spent,
      remaining: budget - spent,
      pct,
      status:
        budget <= 0 ? 'ok' : pct > 100 ? 'over' : pct >= 80 ? 'attention' : 'ok',
      subcategories: Array.from(subcategoryMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 3),
    }
  }).sort((a, b) => {
    const rank: Record<BudgetProgressRow['status'], number> = { over: 0, attention: 1, ok: 2 }
    return rank[a.status] - rank[b.status] || b.spent - a.spent
  })
}

export function getBudgetSummary(rows: BudgetProgressRow[]): {
  totalBudget: number
  totalSpent: number
  pct: number
  overCount: number
  attentionCount: number
} {
  const totalBudget = sum(rows.map((row) => row.budget))
  const totalSpent = sum(rows.map((row) => row.spent))
  return {
    totalBudget,
    totalSpent,
    pct: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
    overCount: rows.filter((row) => row.status === 'over').length,
    attentionCount: rows.filter((row) => row.status === 'attention').length,
  }
}

export function getBudgetVsActualData(
  transactions: Transaction[],
  budgets: Record<string, number>,
  period: PeriodKey,
): Array<{ name: string; orcado: number; realizado: number; cor: string }> {
  const bounds = getPeriodBounds(period, transactions.map((transaction) => transaction.date))
  const months = getMonthKeys(bounds.start, bounds.end)
  const filtered = getTransactionsInBounds(transactions, bounds.start, bounds.end).filter(
    (transaction) => transaction.type === 'despesa',
  )
  return EXPENSE_CATEGORIES.map((category) => ({
    name: category.name,
    orcado: (budgets[category.name] ?? 0) * months.length,
    realizado: sum(
      filtered
        .filter((transaction) => transaction.category === category.name)
        .map((transaction) => transaction.amount),
    ),
    cor: category.color,
  }))
    .filter((row) => row.orcado > 0 || row.realizado > 0)
    .sort((a, b) => b.realizado - a.realizado)
}

export function getInvestmentAllocation(
  investments: Investment[],
  usdRate: number,
): Array<{ key: InvestmentClass; name: string; value: number; color: string; share: number }> {
  const totals = INVESTMENT_CLASSES.map((investmentClass) => {
    const value = sum(
      investments
        .filter((investment) => investment.class === investmentClass.key)
        .map((investment) => getInvestmentMetrics(investment, usdRate).current),
    )
    return {
      key: investmentClass.key,
      name: investmentClass.label,
      value,
      color: investmentClass.color,
      share: 0,
    }
  })
  const total = sum(totals.map((entry) => entry.value))
  return totals
    .map((entry) => ({ ...entry, share: total > 0 ? (entry.value / total) * 100 : 0 }))
    .filter((entry) => entry.value > 0)
}

export function getClassPerformance(
  investments: Investment[],
  usdRate: number,
): Array<{
  key: InvestmentClass
  name: string
  color: string
  invested: number
  current: number
  profit: number
  pct: number
  share: number
}> {
  const totalCurrent = sum(
    investments.map((investment) => getInvestmentMetrics(investment, usdRate).current),
  )
  return INVESTMENT_CLASSES.map((investmentClass) => {
    const classInvestments = investments.filter(
      (investment) => investment.class === investmentClass.key,
    )
    const metrics = classInvestments.map((investment) => getInvestmentMetrics(investment, usdRate))
    const invested = sum(metrics.map((metric) => metric.invested))
    const current = sum(metrics.map((metric) => metric.current))
    const profit = current - invested
    return {
      key: investmentClass.key,
      name: investmentClass.label,
      color: investmentClass.color,
      invested,
      current,
      profit,
      pct: invested > 0 ? (profit / invested) * 100 : 0,
      share: totalCurrent > 0 ? (current / totalCurrent) * 100 : 0,
    }
  }).filter((row) => row.invested > 0 || row.current > 0)
}

export function getProventosMonthlySeries(
  movements: InvestmentMovement[],
  period: PeriodKey,
  projectionMonths = 3,
): Array<{
  month: string
  label: string
  proventos: number
  projetado: number
  total: number
  isProjection: boolean
}> {
  const proventoMovements = movements.filter((movement) => movement.type === 'provento')
  const bounds = getPeriodBounds(
    period,
    proventoMovements.map((movement) => movement.date),
  )
  const keys = getMonthKeys(bounds.start, bounds.end)
  const historical = keys.map((key) => {
    const proventos = sum(
      proventoMovements
        .filter((movement) => movement.date.startsWith(key))
        .map((movement) => movement.amount),
    )
    return {
      month: key,
      label: monthLabel(key),
      proventos,
      projetado: 0,
      total: proventos,
      isProjection: false,
    }
  })
  const lastThree = historical.slice(-3)
  const average = safeDivide(sum(lastThree.map((entry) => entry.proventos)), Math.max(lastThree.length, 1))
  const currentMonth = startOfMonth(new Date())
  const projection = Array.from({ length: projectionMonths }, (_, index) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + index + 1, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return {
      month: key,
      label: monthLabel(key),
      proventos: 0,
      projetado: Math.round(average),
      total: Math.round(average),
      isProjection: true,
    }
  })
  return [...historical, ...projection]
}

export function getMonthlyProventos(movements: InvestmentMovement[]): Map<string, number> {
  const grouped = new Map<string, number>()
  movements
    .filter((movement) => movement.type === 'provento')
    .forEach((movement) => {
      const key = movement.date.slice(0, 7)
      grouped.set(key, (grouped.get(key) ?? 0) + movement.amount)
    })
  return grouped
}

export function getCardInvoice(
  transactions: Transaction[],
  cardName: string,
  month: string,
): { total: number; pending: number; paid: number; count: number } {
  const rows = transactions.filter(
    (transaction) =>
      transaction.type === 'despesa' &&
      transaction.paymentMethod === 'credito' &&
      transaction.card === cardName &&
      transaction.date.startsWith(month),
  )
  return {
    total: sum(rows.map((transaction) => transaction.amount)),
    pending: sum(
      rows
        .filter((transaction) => transaction.status === 'pendente')
        .map((transaction) => transaction.amount),
    ),
    paid: sum(
      rows
        .filter((transaction) => transaction.status === 'pago')
        .map((transaction) => transaction.amount),
    ),
    count: rows.length,
  }
}

export function getFutureInstallments(transactions: Transaction[]): Transaction[] {
  const todayString = new Date().toISOString().slice(0, 10)
  return transactions
    .filter(
      (transaction) =>
        transaction.type === 'despesa' &&
        transaction.recurrence === 'parcelado' &&
        transaction.installmentTotal &&
        transaction.date >= todayString,
    )
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function getUpcomingPending(
  transactions: Transaction[],
  limit = 4,
): Transaction[] {
  const todayString = new Date().toISOString().slice(0, 10)
  return transactions
    .filter(
      (transaction) =>
        transaction.status === 'pendente' &&
        transaction.date >= todayString &&
        transaction.type === 'despesa',
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit)
}

export function getRecentTransactions(
  transactions: Transaction[],
  limit = 6,
): Transaction[] {
  return [...transactions]
    .filter((transaction) => transaction.date <= new Date().toISOString().slice(0, 10))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
}

export function getExpenseAverage(transactions: Transaction[], months = 3): number {
  const keys = Array.from({ length: months }, (_, index) => {
    const date = new Date()
    date.setMonth(date.getMonth() - index)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  })
  const totals = keys.map((key) =>
    sum(
      transactions
        .filter(
          (transaction) =>
            transaction.type === 'despesa' && transaction.date.startsWith(key),
        )
        .map((transaction) => transaction.amount),
    ),
  )
  return sum(totals) / months
}

export function getCategoryTotal(
  transactions: Transaction[],
  category: string,
  type: 'receita' | 'despesa' = 'despesa',
): number {
  return sum(
    transactions
      .filter(
        (transaction) => transaction.type === type && transaction.category === category,
      )
      .map((transaction) => transaction.amount),
  )
}

export function getUpcomingMaturities(
  investments: Investment[],
  days = 120,
): Array<{ investment: Investment; days: number }> {
  const today = new Date()
  return investments
    .filter((investment) => {
      if (!investment.maturityDate) return false
      const maturity = parseISO(investment.maturityDate)
      const diff = Math.ceil((maturity.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      return diff >= 0 && diff <= days
    })
    .map((investment) => ({
      investment,
      days: Math.ceil(
        (parseISO(investment.maturityDate as string).getTime() - today.getTime()) /
          (1000 * 60 * 60 * 24),
      ),
    }))
    .sort((a, b) => a.days - b.days)
}

export function getInvestmentClassName(key: InvestmentClass): string {
  return getInvestmentClass(key).label
}

export function describeInvestment(investment: Investment, usdRate: number): string {
  if (investment.class === 'renda-fixa' || investment.class === 'lca' || investment.class === 'lci') {
    return `${investment.institution ?? 'Instituição'} · ${formatTaxDescription(investment)}`
  }
  if (investment.class === 'acoes') {
    return `${investment.sector ?? 'Ações'} · ${investment.quantity ?? 0} ações`
  }
  if (investment.class === 'fiis') {
    return `${investment.segment ?? 'FII'} · ${investment.quantity ?? 0} cotas`
  }
  const valueUsd = (investment.quantity ?? 0) * (investment.currentPriceUsd ?? 0)
  return `${investment.custody === 'wallet' ? 'Carteira própria' : 'Exchange'} · ${formatCurrency(
    valueUsd,
    'USD',
    { decimals: 2 },
  )}`
}

export function formatTaxDescription(investment: Investment): string {
  const rate = investment.rate ?? 0
  switch (investment.indexer) {
    case 'cdi':
      return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(rate)}% do CDI`
    case 'selic':
      return `Selic + ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(rate)}%`
    case 'ipca':
      return `IPCA + ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(rate)}%`
    case 'prefixado':
      return `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(rate)}% a.a.`
    default:
      return 'Taxa não informada'
  }
}

export function getClassAllocationText(
  investments: Investment[],
  usdRate: number,
): string {
  const allocation = getInvestmentAllocation(investments, usdRate)
  return allocation.map((entry) => `${entry.name} ${formatPercent(entry.share, 0)}`).join(' · ')
}

export function formatMonthRange(period: PeriodKey): string {
  const bounds = getPeriodBounds(period)
  const start = monthLabelWithYear(`${bounds.start.getFullYear()}-${String(bounds.start.getMonth() + 1).padStart(2, '0')}`)
  const end = monthLabelWithYear(`${bounds.end.getFullYear()}-${String(bounds.end.getMonth() + 1).padStart(2, '0')}`)
  if (start === end) return start
  return `${start} — ${end}`
}
