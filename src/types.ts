export type Theme = 'dark' | 'light'
export type PageKey =
  | 'overview'
  | 'expenses'
  | 'savings'
  | 'investments'
  | 'currencies'
  | 'settings'

export type TransactionType = 'receita' | 'despesa'
export type PaymentMethod = 'pix' | 'credito' | 'debito' | 'boleto' | 'dinheiro'
export type TransactionStatus = 'pago' | 'pendente'
export type Recurrence = 'unico' | 'fixo' | 'parcelado'

export interface Transaction {
  id: string
  type: TransactionType
  description: string
  amount: number
  date: string
  category: string
  subcategory: string
  paymentMethod: PaymentMethod
  status: TransactionStatus
  recurrence: Recurrence
  card?: string
  installmentNumber?: number
  installmentTotal?: number
  purchaseId?: string
  notes?: string
  createdAt?: string
}

export type InvestmentClass = 'renda-fixa' | 'lca' | 'lci' | 'acoes' | 'fiis' | 'cripto'
export type Indexer = 'selic' | 'cdi' | 'ipca' | 'prefixado'
export type Custody = 'exchange' | 'wallet'

export interface Investment {
  id: string
  class: InvestmentClass
  name: string
  ticker: string
  notes?: string
  createdAt?: string
  // Renda fixa, LCA e LCI
  institution?: string
  indexer?: Indexer
  rate?: number
  applicationDate?: string
  maturityDate?: string
  liquidity?: string
  investedAmount?: number
  currentValue?: number
  // Ações e FIIs
  sector?: string
  segment?: string
  quantity?: number
  averagePrice?: number
  currentPrice?: number
  lastYield?: number
  // Criptomoedas
  custody?: Custody
  averagePriceUsd?: number
  currentPriceUsd?: number
}

export type MovementType = 'aporte' | 'resgate' | 'provento'

export interface InvestmentMovement {
  id: string
  investmentId: string
  ticker: string
  type: MovementType
  date: string
  amount: number
  quantity?: number
  notes?: string
}

export interface HistoryPoint {
  month: string
  invested: number
  value: number
}

export type SavingsMovementType = 'aporte' | 'resgate'

export interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  initialAmount: number
  targetDate?: string
  color: string
  icon?: string
  notes?: string
  createdAt?: string
}

export interface SavingsMovement {
  id: string
  goalId: string
  type: SavingsMovementType
  amount: number
  date: string
  notes?: string
}

export interface SavingsGoalMetrics {
  saved: number
  contributed: number
  withdrawn: number
  remaining: number
  progress: number
  monthsLeft: number | null
  monthlyNeeded: number | null
  completed: boolean
}

export interface FinanceSettings {
  userName: string
  initialCash: number
  usdRate: number
}

export interface FinanceData {
  version: number
  transactions: Transaction[]
  budgets: Record<string, number>
  investments: Investment[]
  movements: InvestmentMovement[]
  savingsGoals: SavingsGoal[]
  savingsMovements: SavingsMovement[]
  portfolioHistory: HistoryPoint[]
  settings: FinanceSettings
}

export type PeriodKey = '1m' | '3m' | '6m' | '12m' | 'all'
export type ChartType = 'bar' | 'line' | 'area' | 'donut' | 'table'

export interface WidgetSetting {
  enabled: boolean
  type: ChartType
  period: PeriodKey
  stacked?: boolean
}

export type WidgetSettings = Record<string, WidgetSetting>

export interface WidgetDefinition {
  id: string
  page: Exclude<PageKey, 'settings'>
  title: string
  description: string
  types: ChartType[]
  defaultType: ChartType
  defaultPeriod: PeriodKey
  supportsPeriod?: boolean
  supportsStacked?: boolean
  group?: string
}

export interface CategoryMeta {
  name: string
  color: string
  subcategories: string[]
}

export interface ChartSeries {
  key: string
  label: string
  color: string
  kind?: 'bar' | 'line' | 'area'
  dashed?: boolean
}

export interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  format?: (value: unknown, row: Record<string, unknown>) => string
}

export interface MovementInput {
  investmentId: string
  type: MovementType
  date: string
  amount: number
  notes?: string
}

export interface TransactionInput extends Omit<Transaction, 'id' | 'createdAt'> {}
