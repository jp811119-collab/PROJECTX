import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import { STORAGE_KEY } from '../config'
import { createEmptyData, createSeedData } from '../data/seed'
import { currentMonthKey } from '../lib/dates'
import {
  getAvailableCash,
  getInvestmentMetrics,
  getNetWorth,
  getPortfolioTotals,
  getProventosForInvestment,
  uid,
} from '../lib/finance'
import { getSavingsTarget, getSavingsTotal } from '../lib/savings'
import type {
  FinanceData,
  FinanceSettings,
  Investment,
  InvestmentMovement,
  MovementInput,
  SavingsGoal,
  SavingsMovement,
  Transaction,
} from '../types'

type FinanceAction =
  | { type: 'ADD_TRANSACTIONS'; payload: Transaction[] }
  | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; id: string }
  | { type: 'DUPLICATE_TRANSACTION'; id: string }
  | { type: 'SET_BUDGETS'; payload: Record<string, number> }
  | { type: 'ADD_INVESTMENT'; payload: Investment }
  | { type: 'UPDATE_INVESTMENT'; payload: Investment }
  | { type: 'DELETE_INVESTMENT'; id: string }
  | { type: 'ADD_MOVEMENT'; payload: MovementInput }
  | { type: 'ADD_SAVINGS_GOAL'; payload: SavingsGoal }
  | { type: 'UPDATE_SAVINGS_GOAL'; payload: SavingsGoal }
  | { type: 'DELETE_SAVINGS_GOAL'; id: string }
  | { type: 'ADD_SAVINGS_MOVEMENT'; payload: SavingsMovement }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<FinanceSettings> }
  | { type: 'IMPORT_DATA'; payload: FinanceData }
  | { type: 'RESTORE_SAMPLE' }
  | { type: 'CLEAR_DATA' }

type StarterMode = 'sample' | 'empty'

function createFallbackData(mode: StarterMode, userName: string): FinanceData {
  if (mode === 'sample') return createSeedData(userName)
  return createEmptyData({ userName: userName || 'Investidor', initialCash: 0, usdRate: 5.4 })
}

function loadInitialData(storageKey: string, mode: StarterMode, userName: string): FinanceData {
  if (typeof window === 'undefined') return createFallbackData(mode, userName)
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return createFallbackData(mode, userName)
    const parsed = JSON.parse(raw) as Partial<FinanceData>
    if (
      !parsed ||
      !Array.isArray(parsed.transactions) ||
      !Array.isArray(parsed.investments) ||
      !Array.isArray(parsed.movements) ||
      !parsed.settings
    ) {
      return createFallbackData(mode, userName)
    }
    return {
      version: parsed.version ?? 1,
      transactions: parsed.transactions,
      budgets: parsed.budgets ?? {},
      investments: parsed.investments,
      movements: parsed.movements,
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
      savingsMovements: Array.isArray(parsed.savingsMovements) ? parsed.savingsMovements : [],
      portfolioHistory: Array.isArray(parsed.portfolioHistory) ? parsed.portfolioHistory : [],
      settings: {
        userName: parsed.settings.userName ?? userName ?? 'Investidor',
        initialCash: Number(parsed.settings.initialCash) || 0,
        usdRate: Number(parsed.settings.usdRate) || 5.4,
      },
    }
  } catch {
    return createFallbackData(mode, userName)
  }
}

function syncCurrentHistory(data: FinanceData, investments: Investment[], movements: InvestmentMovement[]): FinanceData['portfolioHistory'] {
  const totals = getPortfolioTotals(investments, movements, data.settings.usdRate)
  const month = currentMonthKey()
  const history = [...data.portfolioHistory]
  const lastIndex = history.findIndex((point) => point.month === month)
  if (lastIndex >= 0) {
    history[lastIndex] = {
      ...history[lastIndex],
      invested: Math.round(totals.invested * 100) / 100,
      value: Math.round(totals.current * 100) / 100,
    }
    return history
  }
  history.push({
    month,
    invested: Math.round(totals.invested * 100) / 100,
    value: Math.round(totals.current * 100) / 100,
  })
  return history.slice(-36)
}

function addMovementToInvestment(
  investment: Investment,
  input: MovementInput,
  usdRate: number,
): { investment: Investment; quantity?: number } {
  const amount = Math.max(0, input.amount)
  if (input.type === 'provento') return { investment }

  if (investment.class === 'renda-fixa' || investment.class === 'lca' || investment.class === 'lci') {
    if (input.type === 'aporte') {
      return {
        investment: {
          ...investment,
          investedAmount: (investment.investedAmount ?? 0) + amount,
          currentValue: (investment.currentValue ?? 0) + amount,
        },
      }
    }
    const currentValue = investment.currentValue ?? 0
    const investedAmount = investment.investedAmount ?? 0
    const redeemed = Math.min(amount, currentValue)
    const costShare = currentValue > 0 ? (redeemed / currentValue) * investedAmount : 0
    return {
      investment: {
        ...investment,
        currentValue: Math.max(0, currentValue - redeemed),
        investedAmount: Math.max(0, investedAmount - costShare),
      },
    }
  }

  const quantity = investment.quantity ?? 0
  if (investment.class === 'cripto') {
    const unitPriceBrl = (investment.currentPriceUsd ?? 0) * usdRate
    if (unitPriceBrl <= 0) return { investment }
    const quantityDelta = amount / unitPriceBrl
    if (input.type === 'aporte') {
      const newQuantity = quantity + quantityDelta
      const newAverage =
        newQuantity > 0
          ? (quantity * (investment.averagePriceUsd ?? 0) + quantityDelta * (investment.currentPriceUsd ?? 0)) /
            newQuantity
          : investment.averagePriceUsd
      return {
        investment: { ...investment, quantity: newQuantity, averagePriceUsd: newAverage },
        quantity: quantityDelta,
      }
    }
    return {
      investment: { ...investment, quantity: Math.max(0, quantity - quantityDelta) },
      quantity: Math.min(quantityDelta, quantity),
    }
  }

  const unitPrice = investment.currentPrice ?? 0
  if (unitPrice <= 0) return { investment }
  const quantityDelta = amount / unitPrice
  if (input.type === 'aporte') {
    const newQuantity = quantity + quantityDelta
    const newAverage =
      newQuantity > 0
        ? (quantity * (investment.averagePrice ?? 0) + amount) / newQuantity
        : investment.averagePrice
    return {
      investment: { ...investment, quantity: newQuantity, averagePrice: newAverage },
      quantity: quantityDelta,
    }
  }
  return {
    investment: { ...investment, quantity: Math.max(0, quantity - quantityDelta) },
    quantity: Math.min(quantityDelta, quantity),
  }
}

function financeReducer(state: FinanceData, action: FinanceAction): FinanceData {
  switch (action.type) {
    case 'ADD_TRANSACTIONS':
      return { ...state, transactions: [...action.payload, ...state.transactions] }

    case 'UPDATE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.map((transaction) =>
          transaction.id === action.payload.id ? action.payload : transaction,
        ),
      }

    case 'DELETE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.filter((transaction) => transaction.id !== action.id),
      }

    case 'DUPLICATE_TRANSACTION': {
      const source = state.transactions.find((transaction) => transaction.id === action.id)
      if (!source) return state
      const copy: Transaction = {
        ...source,
        id: uid('tx'),
        description: `${source.description} (cópia)`,
        date: new Date().toISOString().slice(0, 10),
        status: 'pendente',
        createdAt: new Date().toISOString(),
      }
      return { ...state, transactions: [copy, ...state.transactions] }
    }

    case 'SET_BUDGETS':
      return { ...state, budgets: action.payload }

    case 'ADD_INVESTMENT': {
      const investments = [...state.investments, action.payload]
      return {
        ...state,
        investments,
        portfolioHistory: syncCurrentHistory(state, investments, state.movements),
      }
    }

    case 'UPDATE_INVESTMENT': {
      const investments = state.investments.map((investment) =>
        investment.id === action.payload.id ? action.payload : investment,
      )
      return {
        ...state,
        investments,
        portfolioHistory: syncCurrentHistory(state, investments, state.movements),
      }
    }

    case 'DELETE_INVESTMENT': {
      const investments = state.investments.filter((investment) => investment.id !== action.id)
      const movements = state.movements.filter((movement) => movement.investmentId !== action.id)
      return {
        ...state,
        investments,
        movements,
        portfolioHistory: syncCurrentHistory(state, investments, movements),
      }
    }

    case 'ADD_MOVEMENT': {
      const investment = state.investments.find((item) => item.id === action.payload.investmentId)
      if (!investment) return state
      const { investment: updatedInvestment, quantity } = addMovementToInvestment(
        investment,
        action.payload,
        state.settings.usdRate,
      )
      const movement: InvestmentMovement = {
        id: uid('mov'),
        investmentId: investment.id,
        ticker: investment.ticker,
        type: action.payload.type,
        date: action.payload.date,
        amount: action.payload.amount,
        quantity,
        notes: action.payload.notes,
      }
      const investments = state.investments.map((item) =>
        item.id === updatedInvestment.id ? updatedInvestment : item,
      )
      const movements = [movement, ...state.movements]
      return {
        ...state,
        investments,
        movements,
        portfolioHistory: syncCurrentHistory(state, investments, movements),
      }
    }

    case 'ADD_SAVINGS_GOAL':
      return { ...state, savingsGoals: [...state.savingsGoals, action.payload] }

    case 'UPDATE_SAVINGS_GOAL':
      return {
        ...state,
        savingsGoals: state.savingsGoals.map((goal) =>
          goal.id === action.payload.id ? action.payload : goal,
        ),
      }

    case 'DELETE_SAVINGS_GOAL':
      return {
        ...state,
        savingsGoals: state.savingsGoals.filter((goal) => goal.id !== action.id),
        savingsMovements: state.savingsMovements.filter((movement) => movement.goalId !== action.id),
      }

    case 'ADD_SAVINGS_MOVEMENT':
      return { ...state, savingsMovements: [action.payload, ...state.savingsMovements] }

    case 'UPDATE_SETTINGS': {
      const settings = { ...state.settings, ...action.payload }
      const nextState = { ...state, settings }
      return {
        ...nextState,
        portfolioHistory: syncCurrentHistory(nextState, state.investments, state.movements),
      }
    }

    case 'IMPORT_DATA':
      return {
        ...action.payload,
        savingsGoals: Array.isArray(action.payload.savingsGoals) ? action.payload.savingsGoals : [],
        savingsMovements: Array.isArray(action.payload.savingsMovements)
          ? action.payload.savingsMovements
          : [],
      }

    case 'RESTORE_SAMPLE':
      return createSeedData(state.settings.userName)

    case 'CLEAR_DATA':
      return createEmptyData(state.settings)

    default:
      return state
  }
}

interface FinanceContextValue {
  data: FinanceData
  dispatch: Dispatch<FinanceAction>
  portfolio: ReturnType<typeof getPortfolioTotals>
  availableCash: number
  netWorth: number
  savingsTotal: number
  savingsTarget: number
  investmentMetrics: Map<string, ReturnType<typeof getInvestmentMetrics>>
  proventosByInvestment: Map<string, number>
}

const FinanceContext = createContext<FinanceContextValue | null>(null)

interface FinanceProviderProps {
  children: ReactNode
  storageKey?: string
  starter?: StarterMode
  userName?: string
}

export function FinanceProvider({
  children,
  storageKey = STORAGE_KEY,
  starter = 'sample',
  userName = 'Investidor',
}: FinanceProviderProps) {
  const [data, dispatch] = useReducer(
    financeReducer,
    undefined,
    () => loadInitialData(storageKey, starter, userName),
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      // LocalStorage can be unavailable in private contexts; the UI remains functional.
    }
  }, [data, storageKey])

  const value = useMemo<FinanceContextValue>(() => {
    const portfolio = getPortfolioTotals(data.investments, data.movements, data.settings.usdRate)
    const investmentMetrics = new Map(
      data.investments.map((investment) => [
        investment.id,
        getInvestmentMetrics(investment, data.settings.usdRate),
      ]),
    )
    const proventosByInvestment = new Map(
      data.investments.map((investment) => [
        investment.id,
        getProventosForInvestment(investment.id, data.movements),
      ]),
    )
    return {
      data,
      dispatch,
      portfolio,
      availableCash: getAvailableCash(data),
      netWorth: getNetWorth(data),
      savingsTotal: getSavingsTotal(data.savingsGoals, data.savingsMovements),
      savingsTarget: getSavingsTarget(data.savingsGoals),
      investmentMetrics,
      proventosByInvestment,
    }
  }, [data])

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext)
  if (!context) throw new Error('useFinance deve ser usado dentro de FinanceProvider')
  return context
}
