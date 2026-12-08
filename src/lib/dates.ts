import {
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { PeriodKey } from '../types'

export const today = () => new Date()

export const toDate = (value: string | Date): Date =>
  typeof value === 'string' ? parseISO(value) : value

export const toISODate = (date: Date): string => format(date, 'yyyy-MM-dd')

export const formatDate = (value: string | Date, pattern = 'dd MMM yyyy'): string => {
  const date = toDate(value)
  return isValid(date) ? format(date, pattern, { locale: ptBR }) : '—'
}

export const formatDateLong = (value: string | Date): string =>
  formatDate(value, "EEEE, d 'de' MMMM")

export const formatDateFull = (value: string | Date): string =>
  formatDate(value, "d 'de' MMMM 'de' yyyy")

export const formatDateShort = (value: string | Date): string => formatDate(value, 'dd/MM/yy')

export const formatDayMonth = (value: string | Date): string => formatDate(value, 'dd MMM')

export const monthKey = (value: string | Date): string => {
  const date = toDate(value)
  return format(date, 'yyyy-MM')
}

export const monthLabel = (key: string, style: 'short' | 'long' = 'short'): string => {
  const date = parseISO(`${key}-01`)
  if (!isValid(date)) return key
  const formatted = format(date, style === 'short' ? 'MMM' : 'MMMM', { locale: ptBR })
  return formatted.charAt(0).toUpperCase() + formatted.slice(1).replace('.', '')
}

export const monthLabelWithYear = (key: string): string => {
  const date = parseISO(`${key}-01`)
  if (!isValid(date)) return key
  return format(date, "MMM 'de' yy", { locale: ptBR }).replace('.', '')
}

export function startOfCurrentMonth(): Date {
  return startOfMonth(new Date())
}

export function getPeriodBounds(
  period: PeriodKey,
  allDates: Array<string | Date> = [],
): { start: Date; end: Date; months: number } {
  const now = new Date()
  const end = endOfMonth(now)
  if (period === 'all') {
    const validDates = allDates
      .map(toDate)
      .filter((date) => isValid(date))
      .sort((a, b) => a.getTime() - b.getTime())
    const start = validDates.length ? startOfMonth(validDates[0]) : startOfMonth(subMonths(now, 11))
    return { start, end, months: countMonths(start, end) }
  }
  const count = period === '1m' ? 1 : Number.parseInt(period, 10)
  return {
    start: startOfMonth(subMonths(now, count - 1)),
    end,
    months: count,
  }
}

export function getPreviousPeriodBounds(
  period: PeriodKey,
  allDates: Array<string | Date> = [],
): { start: Date; end: Date; months: number } {
  const current = getPeriodBounds(period, allDates)
  if (period === 'all') return current
  const months = current.months
  const end = endOfMonth(subMonths(current.start, 1))
  const start = startOfMonth(subMonths(end, months - 1))
  return { start, end, months }
}

export function countMonths(start: Date, end: Date): number {
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1
}

export function getMonthKeys(start: Date, end: Date): string[] {
  const keys: string[] = []
  let cursor = startOfMonth(start)
  const last = startOfMonth(end)
  while (cursor <= last && keys.length < 240) {
    keys.push(format(cursor, 'yyyy-MM'))
    cursor = addMonths(cursor, 1)
  }
  return keys
}

export function getLastMonthKeys(count: number, endDate = new Date()): string[] {
  const end = startOfMonth(endDate)
  return Array.from({ length: count }, (_, index) =>
    format(subMonths(end, count - 1 - index), 'yyyy-MM'),
  )
}

export function isDateInRange(value: string | Date, start: Date, end: Date): boolean {
  const date = toDate(value)
  return isValid(date) && date >= start && date <= end
}

export function daysUntil(value: string | Date, reference = new Date()): number {
  return differenceInCalendarDays(toDate(value), reference)
}

export function nextDueDate(day: number, reference = new Date()): Date {
  const year = reference.getFullYear()
  const month = reference.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  let due = new Date(year, month, Math.min(day, lastDay))
  if (due < new Date(reference.getFullYear(), reference.getMonth(), reference.getDate())) {
    due = new Date(year, month + 1, Math.min(day, new Date(year, month + 2, 0).getDate()))
  }
  return due
}

export function dateAtDay(offsetMonths: number, day: number): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() - offsetMonths
  const lastDay = new Date(year, month + 1, 0).getDate()
  return format(new Date(year, month, Math.min(day, lastDay)), 'yyyy-MM-dd')
}

export function addMonthsISO(value: string, months: number): string {
  const date = toDate(value)
  return toISODate(addMonths(date, months))
}

export function currentMonthKey(): string {
  return format(new Date(), 'yyyy-MM')
}

export function currentDateLabel(): string {
  return formatDateLong(new Date()).replace(/^./, (char) => char.toUpperCase())
}
