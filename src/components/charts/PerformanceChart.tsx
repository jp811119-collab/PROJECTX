import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ChartType, TableColumn } from '../../types'
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../lib/format'
import { ChartEmpty, ChartLegend } from './FinancialChart'
import { ChartTooltip } from './ChartTooltip'

interface PerformanceRow {
  key: string
  name: string
  color: string
  invested: number
  current: number
  profit: number
  pct: number
  share: number
}

interface PerformanceChartProps {
  data: PerformanceRow[]
  type: ChartType
}

const tableColumns: TableColumn[] = [
  { key: 'name', label: 'Classe', align: 'left' },
  {
    key: 'invested',
    label: 'Aportado',
    align: 'right',
    format: (value) => formatCurrency(Number(value)),
  },
  {
    key: 'current',
    label: 'Atual',
    align: 'right',
    format: (value) => formatCurrency(Number(value)),
  },
  {
    key: 'profit',
    label: 'Resultado',
    align: 'right',
    format: (value) => formatCurrency(Number(value)),
  },
  {
    key: 'pct',
    label: 'Rentab.',
    align: 'right',
    format: (value) => formatPercent(Number(value), 1, true),
  },
]

export function PerformanceChart({ data, type }: PerformanceChartProps) {
  if (!data.length) {
    return (
      <ChartEmpty
        title="Sem posições para analisar"
        description="Adicione ativos à carteira para acompanhar a rentabilidade."
      />
    )
  }

  if (type === 'table') {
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
            {data.map((row) => (
              <tr key={row.key}>
                {tableColumns.map((column) => (
                  <td key={column.key} className={`align-${column.align ?? 'left'}`}>
                    {column.format
                      ? column.format(row[column.key as keyof PerformanceRow], row as any)
                      : String(row[column.key as keyof PerformanceRow])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="cartesian-wrap">
      <ChartLegend
        items={[
          { label: 'Resultado (R$)', color: '#F59E0B' },
          { label: 'Rentabilidade (%)', color: '#06B6D4' },
        ]}
      />
      <div style={{ height: 292 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 6, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="name"
              tick={{
                fill: 'var(--text-tertiary)',
                fontSize: 11,
                fontFamily: 'Manrope Variable, sans-serif',
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
            />
            <YAxis
              yAxisId="left"
              tick={{
                fill: 'var(--text-tertiary)',
                fontSize: 11,
                fontFamily: 'Manrope Variable, sans-serif',
              }}
              tickLine={false}
              axisLine={false}
              width={72}
              tickFormatter={(value: number) => formatCompactCurrency(value)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{
                fill: 'var(--text-tertiary)',
                fontSize: 11,
                fontFamily: 'Manrope Variable, sans-serif',
              }}
              tickLine={false}
              axisLine={false}
              width={46}
              tickFormatter={(value: number) => `${value.toFixed(0)}%`}
            />
            <Tooltip content={<ChartTooltip currency="BRL" />} />
            <Bar
              yAxisId="left"
              dataKey="profit"
              name="Resultado"
              radius={[5, 5, 0, 0]}
              maxBarSize={38}
              animationDuration={550}
            >
              {data.map((entry) => (
                <Cell key={entry.key} fill={entry.profit >= 0 ? entry.color : '#EF4444'} />
              ))}
            </Bar>
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="pct"
              name="Rentabilidade"
              stroke="#06B6D4"
              strokeWidth={2}
              dot={{ r: 3, fill: '#06B6D4', strokeWidth: 0 }}
              activeDot={{ r: 4, fill: 'var(--surface)', stroke: '#06B6D4', strokeWidth: 2 }}
              animationDuration={550}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
