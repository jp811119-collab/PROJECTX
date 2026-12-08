const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const usdFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const brlCompact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const usdCompact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const numberFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const integerFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
})

export function formatCurrency(
  value: number,
  currency: 'BRL' | 'USD' = 'BRL',
  options: { compact?: boolean; decimals?: number } = {},
): string {
  const safeValue = Number.isFinite(value) ? value : 0
  if (options.compact) {
    return currency === 'BRL' ? brlCompact.format(safeValue) : usdCompact.format(safeValue)
  }
  if (options.decimals !== undefined) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency,
      minimumFractionDigits: options.decimals,
      maximumFractionDigits: options.decimals,
    }).format(safeValue)
  }
  return currency === 'BRL' ? brlFormatter.format(safeValue) : usdFormatter.format(safeValue)
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0,00'
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatQuantity(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return '0'
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value)
}

export function formatInteger(value: number): string {
  return integerFormatter.format(Number.isFinite(value) ? value : 0)
}

export function formatPercent(value: number, decimals = 1, signed = false): string {
  if (!Number.isFinite(value)) return '0%'
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
  return `${signed && value > 0 ? '+' : ''}${formatted}%`
}

export function formatSignedCurrency(value: number, currency: 'BRL' | 'USD' = 'BRL'): string {
  const prefix = value > 0 ? '+' : ''
  return `${prefix}${formatCurrency(value, currency)}`
}

export function formatTaxRate(investment: {
  indexer?: string
  rate?: number
}): string {
  const rate = investment.rate ?? 0
  switch (investment.indexer) {
    case 'cdi':
      return `${formatNumber(rate, rate % 1 === 0 ? 0 : 2)}% do CDI`
    case 'selic':
      return `Selic + ${formatNumber(rate, 2)}%`
    case 'ipca':
      return `IPCA + ${formatNumber(rate, 2)}%`
    case 'prefixado':
      return `${formatNumber(rate, 2)}% a.a.`
    default:
      return '—'
  }
}

export function formatCompactCurrency(value: number, currency: 'BRL' | 'USD' = 'BRL'): string {
  return formatCurrency(value, currency, { compact: true })
}

export function formatInputNumber(value: number): string {
  if (!Number.isFinite(value)) return ''
  return value.toFixed(2).replace('.', ',')
}

export function parseLocaleNumber(input: string): number {
  if (!input) return 0
  const clean = input
    .replace(/\s/g, '')
    .replace(/[^\d,.-]/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.')
  const parsed = Number.parseFloat(clean)
  return Number.isFinite(parsed) ? parsed : 0
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'AU'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function formatMonthsLabel(months: number): string {
  return months === 1 ? '1 mês' : `${months} meses`
}

export const numberFormat = numberFormatter
