import { differenceInCalendarMonths, endOfMonth, parseISO, startOfMonth, subMonths } from 'date-fns'
import type {
  FinanceData,
  SavingsGoal,
  SavingsGoalMetrics,
  SavingsMovement,
} from '../types'
import { getMonthKeys, isDateInRange, monthLabel, toDate } from './dates'
import { safeDivide, sum } from './finance'

export function getSavingsMovementsForGoal(
  goalId: string,
  movements: SavingsMovement[],
): SavingsMovement[] {
  return movements
    .filter((movement) => movement.goalId === goalId)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function getSavingsGoalMetrics(
  goal: SavingsGoal,
  movements: SavingsMovement[],
  reference = new Date(),
): SavingsGoalMetrics {
  const goalMovements = movements.filter((movement) => movement.goalId === goal.id)
  const contributed = sum(
    goalMovements.filter((movement) => movement.type === 'aporte').map((movement) => movement.amount),
  )
  const withdrawn = sum(
    goalMovements.filter((movement) => movement.type === 'resgate').map((movement) => movement.amount),
  )
  const saved = Math.max(0, (Number(goal.initialAmount) || 0) + contributed - withdrawn)
  const target = Math.max(0, Number(goal.targetAmount) || 0)
  const remaining = Math.max(0, target - saved)
  const progress = target > 0 ? Math.min(100, safeDivide(saved, target) * 100) : saved > 0 ? 100 : 0

  let monthsLeft: number | null = null
  if (goal.targetDate) {
    const targetDate = toDate(goal.targetDate)
    if (!Number.isNaN(targetDate.getTime())) {
      monthsLeft = Math.max(0, differenceInCalendarMonths(targetDate, reference))
    }
  }

  return {
    saved,
    contributed,
    withdrawn,
    remaining,
    progress,
    monthsLeft,
    monthlyNeeded: monthsLeft && monthsLeft > 0 ? remaining / monthsLeft : remaining > 0 ? remaining : 0,
    completed: target > 0 && saved >= target,
  }
}

export function getSavingsTotal(
  goals: SavingsGoal[],
  movements: SavingsMovement[],
  reference = new Date(),
): number {
  return sum(goals.map((goal) => getSavingsGoalMetrics(goal, movements, reference).saved))
}

export function getSavingsTarget(goals: SavingsGoal[]): number {
  return sum(goals.map((goal) => Math.max(0, Number(goal.targetAmount) || 0)))
}

export function getSavingsNetForMonth(
  movements: SavingsMovement[],
  key: string,
): { aportes: number; resgates: number; saldo: number } {
  const monthMovements = movements.filter((movement) => movement.date.startsWith(key))
  const aportes = sum(
    monthMovements.filter((movement) => movement.type === 'aporte').map((movement) => movement.amount),
  )
  const resgates = sum(
    monthMovements.filter((movement) => movement.type === 'resgate').map((movement) => movement.amount),
  )
  return { aportes, resgates, saldo: aportes - resgates }
}

export function getSavingsSeries(
  goals: SavingsGoal[],
  movements: SavingsMovement[],
  months = 6,
  reference = new Date(),
): Array<{ month: string; label: string; guardado: number; aportes: number; resgates: number }> {
  const start = startOfMonth(subMonths(reference, Math.max(1, months) - 1))
  const end = endOfMonth(reference)
  const keys = getMonthKeys(start, end)
  const initial = sum(goals.map((goal) => Number(goal.initialAmount) || 0))

  return keys.map((key) => {
    const monthEnd = endOfMonth(parseISO(`${key}-01`))
    const upToMonth = movements.filter((movement) => isDateInRange(movement.date, start, monthEnd))
    const monthMovements = movements.filter((movement) => movement.date.startsWith(key))
    const accumulatedAportes = sum(
      upToMonth.filter((movement) => movement.type === 'aporte').map((movement) => movement.amount),
    )
    const accumulatedResgates = sum(
      upToMonth.filter((movement) => movement.type === 'resgate').map((movement) => movement.amount),
    )
    const aportes = sum(
      monthMovements.filter((movement) => movement.type === 'aporte').map((movement) => movement.amount),
    )
    const resgates = sum(
      monthMovements.filter((movement) => movement.type === 'resgate').map((movement) => movement.amount),
    )
    return {
      month: key,
      label: monthLabel(key),
      guardado: Math.max(0, initial + accumulatedAportes - accumulatedResgates),
      aportes,
      resgates,
    }
  })
}

export function getSavingsTotalForData(data: FinanceData, reference = new Date()): number {
  return getSavingsTotal(data.savingsGoals, data.savingsMovements, reference)
}

export function getNearestSavingsGoal(
  goals: SavingsGoal[],
  movements: SavingsMovement[],
  reference = new Date(),
): { goal: SavingsGoal; metrics: SavingsGoalMetrics } | null {
  let best: { goal: SavingsGoal; metrics: SavingsGoalMetrics } | null = null
  goals.forEach((goal) => {
    const metrics = getSavingsGoalMetrics(goal, movements, reference)
    if (metrics.completed) return
    if (!best || (metrics.monthsLeft ?? Number.POSITIVE_INFINITY) < (best.metrics.monthsLeft ?? Number.POSITIVE_INFINITY)) {
      best = { goal, metrics }
    }
  })
  return best
}
