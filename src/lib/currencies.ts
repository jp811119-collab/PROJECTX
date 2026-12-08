import { RATES_CACHE_KEY } from '../config'

export interface CurrencyMeta {
  code: string
  name: string
  flag: string
  symbol: string
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', name: 'Dólar americano', flag: '🇺🇸', symbol: 'US$' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺', symbol: '€' },
  { code: 'GBP', name: 'Libra esterlina', flag: '🇬🇧', symbol: '£' },
  { code: 'JPY', name: 'Iene japonês', flag: '🇯🇵', symbol: '¥' },
  { code: 'CHF', name: 'Franco suíço', flag: '🇨🇭', symbol: 'Fr' },
  { code: 'CAD', name: 'Dólar canadense', flag: '🇨🇦', symbol: 'C$' },
  { code: 'AUD', name: 'Dólar australiano', flag: '🇦🇺', symbol: 'A$' },
  { code: 'CNY', name: 'Yuan chinês', flag: '🇨🇳', symbol: '¥' },
  { code: 'ARS', name: 'Peso argentino', flag: '🇦🇷', symbol: '$' },
  { code: 'CLP', name: 'Peso chileno', flag: '🇨🇱', symbol: '$' },
  { code: 'MXN', name: 'Peso mexicano', flag: '🇲🇽', symbol: '$' },
]

export const BRL_META: CurrencyMeta = {
  code: 'BRL',
  name: 'Real brasileiro',
  flag: '🇧🇷',
  symbol: 'R$',
}

export const ALL_CURRENCIES: CurrencyMeta[] = [BRL_META, ...CURRENCIES]

export const CURRENCY_MAP: Record<string, CurrencyMeta> = Object.fromEntries(
  ALL_CURRENCIES.map((currency) => [currency.code, currency]),
)

export interface CurrencyQuote {
  code: string
  name: string
  flag: string
  bid: number
  ask?: number
  high?: number
  low?: number
  pctChange?: number
  updatedAt: string
}

export type RatesSource = 'awesomeapi' | 'er-api' | 'offline' | 'cache'

export interface RatesSnapshot {
  base: 'BRL'
  quotes: Record<string, CurrencyQuote>
  fetchedAt: string
  source: RatesSource
  stale?: boolean
}

export interface CurrencyHistoryPoint {
  date: string
  label: string
  value: number
}

const REQUEST_TIMEOUT = 9_000
const CODES = CURRENCIES.map((currency) => currency.code)

const OFFLINE_RATES: Record<string, number> = {
  USD: 5.59,
  EUR: 6.05,
  GBP: 7.25,
  JPY: 0.037,
  CHF: 6.2,
  CAD: 4.01,
  AUD: 3.64,
  CNY: 0.77,
  ARS: 0.0057,
  CLP: 0.0058,
  MXN: 0.3,
}

export function formatCurrencyCode(
  value: number,
  code: string,
  options: { decimals?: number; compact?: boolean } = {},
): string {
  const safe = Number.isFinite(value) ? value : 0
  try {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: options.decimals,
      maximumFractionDigits: options.decimals ?? (Math.abs(safe) < 1 ? 4 : 2),
      notation: options.compact ? 'compact' : 'standard',
    }).format(safe)
  } catch {
    return `${CURRENCY_MAP[code]?.symbol ?? code} ${safe.toFixed(2)}`
  }
}

export function formatRate(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const decimals = value < 0.1 ? 4 : value < 10 ? 4 : 2
  return formatCurrencyCode(value, 'BRL', { decimals }).replace(/\s/g, ' ')
}

export function currencyName(code: string): string {
  return CURRENCY_MAP[code]?.name ?? code
}

export function currencyFlag(code: string): string {
  return CURRENCY_MAP[code]?.flag ?? '🏳️'
}

function withTimeout<T>(task: (signal: AbortSignal) => Promise<T>, timeout = REQUEST_TIMEOUT): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeout)
  return task(controller.signal).finally(() => window.clearTimeout(timer))
}

function parseAwesomeDate(createDate?: string, timestamp?: string): string {
  if (createDate) {
    const normalized = createDate.replace(' ', 'T')
    const date = new Date(normalized)
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  if (timestamp && /^\d+$/.test(timestamp)) {
    return new Date(Number(timestamp) * 1000).toISOString()
  }
  return new Date().toISOString()
}

async function fetchAwesomeRates(signal: AbortSignal): Promise<RatesSnapshot> {
  const pairs = CODES.map((code) => `${code}-BRL`).join(',')
  const response = await fetch(`https://economia.awesomeapi.com.br/json/last/${pairs}`, { signal })
  if (!response.ok) throw new Error(`AwesomeAPI respondeu ${response.status}`)
  const payload = (await response.json()) as Record<
    string,
    {
      code?: string
      bid?: string
      ask?: string
      high?: string
      low?: string
      pctChange?: string
      create_date?: string
      timestamp?: string
    }
  >
  const quotes: Record<string, CurrencyQuote> = {}
  Object.entries(payload).forEach(([key, raw]) => {
    const code = raw.code || key.replace('BRL', '')
    const bid = Number(raw.bid)
    if (!code || !Number.isFinite(bid) || bid <= 0) return
    const meta = CURRENCY_MAP[code]
    quotes[code] = {
      code,
      name: meta?.name ?? code,
      flag: meta?.flag ?? '🏳️',
      bid,
      ask: Number(raw.ask) || undefined,
      high: Number(raw.high) || undefined,
      low: Number(raw.low) || undefined,
      pctChange: Number(raw.pctChange) || 0,
      updatedAt: parseAwesomeDate(raw.create_date, raw.timestamp),
    }
  })
  if (Object.keys(quotes).length < 3) throw new Error('Cotações insuficientes recebidas.')
  return {
    base: 'BRL',
    quotes,
    fetchedAt: new Date().toISOString(),
    source: 'awesomeapi',
  }
}

async function fetchErApiRates(signal: AbortSignal): Promise<RatesSnapshot> {
  const response = await fetch('https://open.er-api.com/v6/latest/BRL', { signal })
  if (!response.ok) throw new Error(`ExchangeRate-API respondeu ${response.status}`)
  const payload = (await response.json()) as {
    result?: string
    rates?: Record<string, number>
    time_last_update_unix?: number
  }
  if (payload.result !== 'success' || !payload.rates) {
    throw new Error('ExchangeRate-API retornou dados inválidos.')
  }
  const updatedAt = payload.time_last_update_unix
    ? new Date(payload.time_last_update_unix * 1000).toISOString()
    : new Date().toISOString()
  const quotes: Record<string, CurrencyQuote> = {}
  CODES.forEach((code) => {
    const inverse = payload.rates?.[code]
    if (!inverse || inverse <= 0) return
    const meta = CURRENCY_MAP[code]
    quotes[code] = {
      code,
      name: meta?.name ?? code,
      flag: meta?.flag ?? '🏳️',
      bid: 1 / inverse,
      updatedAt,
    }
  })
  if (Object.keys(quotes).length < 3) throw new Error('Cotações insuficientes recebidas.')
  return {
    base: 'BRL',
    quotes,
    fetchedAt: new Date().toISOString(),
    source: 'er-api',
  }
}

export function offlineSnapshot(): RatesSnapshot {
  const now = new Date().toISOString()
  const quotes: Record<string, CurrencyQuote> = {}
  CODES.forEach((code) => {
    const meta = CURRENCY_MAP[code]
    quotes[code] = {
      code,
      name: meta?.name ?? code,
      flag: meta?.flag ?? '🏳️',
      bid: OFFLINE_RATES[code] ?? 1,
      updatedAt: now,
    }
  })
  return { base: 'BRL', quotes, fetchedAt: now, source: 'offline' }
}

export async function fetchRates(): Promise<RatesSnapshot> {
  try {
    return await withTimeout(fetchAwesomeRates)
  } catch {
    try {
      return await withTimeout(fetchErApiRates)
    } catch {
      return offlineSnapshot()
    }
  }
}

export function readRatesCache(): RatesSnapshot | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(RATES_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as RatesSnapshot
    if (!parsed || parsed.base !== 'BRL' || !parsed.quotes || !parsed.fetchedAt) return null
    return { ...parsed, source: parsed.source === 'offline' ? 'cache' : parsed.source, stale: true }
  } catch {
    return null
  }
}

export function writeRatesCache(snapshot: RatesSnapshot): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(snapshot))
  } catch {
    // Cache is a progressive enhancement.
  }
}

export function convertCurrency(
  value: number,
  from: string,
  to: string,
  quotes: Record<string, CurrencyQuote>,
): number {
  const safe = Number.isFinite(value) ? value : 0
  if (from === to) return safe
  const fromRate = from === 'BRL' ? 1 : quotes[from]?.bid
  const toRate = to === 'BRL' ? 1 : quotes[to]?.bid
  if (!fromRate || !toRate) return 0
  return (safe * fromRate) / toRate
}

export async function fetchCurrencyHistory(
  code: string,
  days = 30,
): Promise<CurrencyHistoryPoint[]> {
  if (code === 'BRL') return []
  const response = await withTimeout((signal) =>
    fetch(`https://economia.awesomeapi.com.br/json/daily/${code}-BRL/${days}`, { signal }),
  )
  if (!response.ok) throw new Error(`Histórico indisponível (${response.status})`)
  const payload = (await response.json()) as Array<{
    bid?: string
    timestamp?: string
    create_date?: string
  }>
  if (!Array.isArray(payload)) throw new Error('Histórico em formato inesperado.')
  return payload
    .map((item) => {
      const value = Number(item.bid)
      const timestamp = Number(item.timestamp)
      if (!Number.isFinite(value) || !Number.isFinite(timestamp)) return null
      const date = new Date(timestamp * 1000)
      return {
        date: date.toISOString(),
        label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
        value,
      }
    })
    .filter((point): point is CurrencyHistoryPoint => Boolean(point))
    .sort((a, b) => a.date.localeCompare(b.date))
}
