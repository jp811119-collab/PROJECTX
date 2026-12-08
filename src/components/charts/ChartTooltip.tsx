import { formatCurrency, formatPercent } from '../../lib/format'

interface ChartTooltipProps {
  active?: boolean
  payload?: any[]
  label?: string | number
  currency?: 'BRL' | 'USD'
  formatValue?: (value: number, entry: any) => string
  hideSecondary?: boolean
}

export function ChartTooltip({
  active,
  payload,
  label,
  currency = 'BRL',
  formatValue,
  hideSecondary,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const firstPayload = payload[0]?.payload
  const heading =
    label ??
    firstPayload?.name ??
    firstPayload?.label ??
    payload[0]?.name ??
    'Detalhamento'

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-heading">{String(heading)}</div>
      <div className="chart-tooltip-body">
        {payload.map((entry, index) => {
          const value = Number(entry.value)
          const dataKey = String(entry.dataKey ?? '')
          const isPercent =
            dataKey === 'pct' ||
            dataKey === 'rentabilidade' ||
            dataKey === 'share' ||
            dataKey.toLowerCase().includes('percent')
          const formatted =
            formatValue?.(value, entry) ??
            (isPercent ? formatPercent(value, 1) : formatCurrency(value, currency))
          const share =
            !hideSecondary && !isPercent && entry.payload?.share !== undefined
              ? formatPercent(Number(entry.payload.share), 1)
              : null
          const pct =
            !hideSecondary && !isPercent && entry.payload?.pct !== undefined
              ? formatPercent(Number(entry.payload.pct), 1)
              : null
          return (
            <div className="chart-tooltip-row" key={`${entry.dataKey ?? 'item'}-${index}`}>
              <span
                className="chart-tooltip-dot"
                style={{ backgroundColor: entry.color ?? entry.payload?.color ?? 'var(--gold)' }}
              />
              <span className="chart-tooltip-label">{entry.name ?? 'Valor'}</span>
              <span className="chart-tooltip-value">
                {formatted}
                {share ? <small>{share}</small> : null}
                {pct ? <small>{pct}</small> : null}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
