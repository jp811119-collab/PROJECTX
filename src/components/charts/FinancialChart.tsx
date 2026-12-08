import { useId } from 'react'
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNoAxesCombined } from 'lucide-react'
import type { ChartSeries, ChartType, TableColumn } from '../../types'
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../lib/format'
import { ChartTooltip } from './ChartTooltip'

interface DonutConfig {
  nameKey: string
  valueKey: string
  colorKey?: string
  centerLabel?: string
}

interface FinancialChartProps {
  data: Array<Record<string, any>>
  type: ChartType
  xKey: string
  series: ChartSeries[]
  currency?: 'BRL' | 'USD'
  stacked?: boolean
  tableColumns?: TableColumn[]
  donut?: DonutConfig
  colorByCategory?: boolean
  horizontal?: boolean
  height?: number
  emptyTitle?: string
  emptyDescription?: string
  formatValue?: (value: number, entry: any) => string
  showLegend?: boolean
  xTickFormatter?: (value: string) => string
}

function ChartEmpty({ title, description }: { title: string; description?: string }) {
  return (
    <div className="chart-empty">
      <div className="chart-empty-icon">
        <ChartNoAxesCombined size={23} />
      </div>
      <strong>{title}</strong>
      {description ? <span>{description}</span> : null}
    </div>
  )
}

function ChartLegend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <div className="chart-legend">
      {items.map((item) => (
        <span className="chart-legend-item" key={item.label}>
          <span className="chart-legend-dot" style={{ backgroundColor: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  )
}

function TableView({
  data,
  xKey,
  series,
  currency,
  columns,
  xTickFormatter,
}: {
  data: Array<Record<string, any>>
  xKey: string
  series: ChartSeries[]
  currency: 'BRL' | 'USD'
  columns?: TableColumn[]
  xTickFormatter?: (value: string) => string
}) {
  const tableColumns: TableColumn[] =
    columns ??
    [
      {
        key: xKey,
        label: 'Período',
        align: 'left' as const,
        format: (value: unknown) => (xTickFormatter ? xTickFormatter(String(value)) : String(value)),
      },
      ...series.map((item) => ({
        key: item.key,
        label: item.label,
        align: 'right' as const,
        format: (value: unknown) => formatCurrency(Number(value), currency),
      })),
    ]

  return (
    <div className="chart-table-wrap">
      <table className="mini-table">
        <thead>
          <tr>
            {tableColumns.map((column) => (
              <th key={column.key} className={`align-${column.align ?? 'left'}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={String(row[xKey] ?? index)}>
              {tableColumns.map((column) => {
                const rawValue = row[column.key]
                const display = column.format
                  ? column.format(rawValue, row)
                  : typeof rawValue === 'number'
                    ? formatCurrency(rawValue, currency)
                    : String(rawValue ?? '—')
                return (
                  <td key={column.key} className={`align-${column.align ?? 'left'}`}>
                    {display}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function FinancialChart({
  data,
  type,
  xKey,
  series,
  currency = 'BRL',
  stacked,
  tableColumns,
  donut,
  colorByCategory,
  horizontal,
  height = 288,
  emptyTitle = 'Sem dados para exibir',
  emptyDescription = 'Adicione lançamentos ou ajuste o período selecionado.',
  formatValue,
  showLegend = true,
  xTickFormatter,
}: FinancialChartProps) {
  const gradientPrefix = useId().replace(/:/g, '')
  const hasData = data.some((row) => series.some((item) => Math.abs(Number(row[item.key])) > 0))
  const donutValueKey = donut?.valueKey ?? 'value'
  const donutData: Array<Record<string, any> & { __value: number }> = donut
    ? data
        .map((row) => ({
          ...row,
          __value: Math.abs(Number(row[donutValueKey])) || 0,
        }))
        .filter((row) => row.__value > 0)
    : []
  const donutTotal = donutData.reduce((total, row) => total + row.__value, 0)

  if (type === 'donut' && donut) {
    if (!donutData.length) return <ChartEmpty title={emptyTitle} description={emptyDescription} />
    return (
      <div className="donut-layout">
        <div className="donut-chart-wrap" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={donutData}
                dataKey="__value"
                nameKey={donut.nameKey}
                innerRadius="63%"
                outerRadius="86%"
                paddingAngle={2.4}
                cornerRadius={4}
                stroke="none"
                animationDuration={650}
              >
                {donutData.map((entry, index) => (
                  <Cell
                    key={`${String(entry[donut.nameKey])}-${index}`}
                    fill={
                      donut.colorKey
                        ? String(entry[donut.colorKey] ?? 'var(--gold)')
                        : ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#F97316', '#06B6D4'][
                            index % 6
                          ]
                    }
                  />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip currency={currency} formatValue={formatValue} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center">
            <span>{donut.centerLabel ?? 'Total'}</span>
            <strong>{formatCurrency(donutTotal, currency, { compact: true })}</strong>
            <small>{donutData.length} grupos</small>
          </div>
        </div>
        <div className="donut-legend">
          {donutData.map((entry, index) => {
            const value = entry.__value
            const color = donut.colorKey
              ? String(entry[donut.colorKey] ?? 'var(--gold)')
              : ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#F97316', '#06B6D4'][index % 6]
            return (
              <div className="donut-legend-row" key={`${String(entry[donut.nameKey])}-${index}`}>
                <span className="donut-legend-dot" style={{ backgroundColor: color }} />
                <span className="donut-legend-name">{String(entry[donut.nameKey])}</span>
                <span className="donut-legend-value">{formatCurrency(value, currency, { compact: true })}</span>
                <span className="donut-legend-share">
                  {formatPercent(donutTotal > 0 ? (value / donutTotal) * 100 : 0, 0)}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (type === 'table') {
    if (!data.length) return <ChartEmpty title={emptyTitle} description={emptyDescription} />
    return (
      <TableView
        data={data}
        xKey={xKey}
        series={series}
        currency={currency}
        columns={tableColumns}
        xTickFormatter={xTickFormatter}
      />
    )
  }

  if (!hasData) return <ChartEmpty title={emptyTitle} description={emptyDescription} />

  const axisTickStyle = {
    fill: 'var(--text-tertiary)',
    fontSize: 11,
    fontFamily: 'Manrope Variable, sans-serif',
  }
  const gridColor = 'var(--chart-grid)'
  const tickFormatter = (value: number) => formatCompactCurrency(value, currency)
  const legendItems = colorByCategory
    ? data
        .filter((row) => Number(row[series[0]?.key]) > 0)
        .map((row) => ({
          label: String(row[donut?.nameKey ?? xKey]),
          color: String(row.color ?? row[donut?.colorKey ?? 'color'] ?? 'var(--gold)'),
        }))
    : series.map((item) => ({ label: item.label, color: item.color }))

  if (horizontal) {
    return (
      <div className="cartesian-wrap">
        {showLegend && legendItems.length > 1 ? <ChartLegend items={legendItems} /> : null}
        <div className="chart-canvas" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, bottom: 4, left: 4 }}
            >
              <CartesianGrid strokeDasharray="3 5" horizontal={false} stroke={gridColor} />
              <XAxis
                type="number"
                tick={axisTickStyle}
                tickLine={false}
                axisLine={false}
                tickFormatter={tickFormatter}
              />
              <YAxis
                type="category"
                dataKey={xKey}
                width={105}
                tick={axisTickStyle}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--chart-hover)' }}
                content={<ChartTooltip currency={currency} formatValue={formatValue} />}
              />
              <Bar dataKey={series[0]?.key} name={series[0]?.label} radius={[0, 5, 5, 0]} barSize={18}>
                {data.map((row, index) => (
                  <Cell
                    key={index}
                    fill={String(
                      row.color ?? row[donut?.colorKey ?? 'color'] ?? series[0]?.color ?? 'var(--gold)',
                    )}
                  />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    )
  }

  return (
    <div className="cartesian-wrap">
      {showLegend && legendItems.length > 0 ? <ChartLegend items={legendItems} /> : null}
      <div className="chart-canvas" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: 0 }}>
            <defs>
              {series.map((item, index) => (
                <linearGradient
                  id={`${gradientPrefix}-grad-${index}`}
                  key={item.key}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={item.color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={item.color} stopOpacity={0.015} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridColor} />
            <XAxis
              dataKey={xKey}
              tick={axisTickStyle}
              tickLine={false}
              axisLine={false}
              minTickGap={18}
              tickMargin={10}
              tickFormatter={xTickFormatter}
            />
            <YAxis
              tick={axisTickStyle}
              tickLine={false}
              axisLine={false}
              width={72}
              tickMargin={4}
              tickFormatter={tickFormatter}
            />
            <Tooltip
              cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '4 4' }}
              content={<ChartTooltip currency={currency} formatValue={formatValue} />}
            />
            {series.map((item, index) => {
              if (type === 'bar' && item.kind !== 'line') {
                return (
                  <Bar
                    key={item.key}
                    dataKey={item.key}
                    name={item.label}
                    fill={item.color}
                    stackId={stacked ? 'stack' : undefined}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={stacked ? 32 : 26}
                    animationDuration={550}
                  >
                    {colorByCategory
                      ? data.map((row, rowIndex) => (
                          <Cell
                            key={rowIndex}
                            fill={String(row.color ?? row[donut?.colorKey ?? 'color'] ?? item.color)}
                          />
                        ))
                      : null}
                  </Bar>
                )
              }
              if (type === 'line' || item.kind === 'line' || type === 'bar') {
                return (
                  <Line
                    key={item.key}
                    type="monotone"
                    dataKey={item.key}
                    name={item.label}
                    stroke={item.color}
                    strokeWidth={item.dashed ? 1.8 : 2.2}
                    strokeDasharray={item.dashed ? '5 5' : undefined}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 2, fill: 'var(--surface)', stroke: item.color }}
                    animationDuration={550}
                  />
                )
              }
              return (
                <Area
                  key={item.key}
                  type="monotone"
                  dataKey={item.key}
                  name={item.label}
                  stroke={item.color}
                  strokeWidth={2.1}
                  fill={`url(#${gradientPrefix}-grad-${index})`}
                  stackId={stacked ? 'stack' : undefined}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, fill: 'var(--surface)', stroke: item.color }}
                  animationDuration={550}
                />
              )
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export { ChartEmpty, ChartLegend }
