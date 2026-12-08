import { useId, type CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

interface KpiDelta {
  label: string
  tone: 'positive' | 'negative' | 'neutral'
}

interface KpiCardProps {
  label: string
  value: string
  icon: LucideIcon
  accent: string
  delta?: KpiDelta
  footnote?: string
  sparkData?: number[]
  valueTone?: 'default' | 'positive' | 'negative' | 'gold'
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const gradientId = useId().replace(/:/g, '')
  if (values.length < 2) return null
  const width = 92
  const height = 34
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width
    const y = height - 3 - ((value - min) / range) * (height - 8)
    return [x, y] as const
  })
  const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
  const area = `${line} L ${width} ${height} L 0 ${height} Z`
  return (
    <svg className="kpi-spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.26" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${gradientId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  accent,
  delta,
  footnote,
  sparkData,
  valueTone = 'default',
}: KpiCardProps) {
  return (
    <article className="kpi-card" style={{ '--accent': accent } as CSSProperties}>
      <div className="kpi-header">
        <span className="kpi-label">{label}</span>
        <span className="kpi-icon">
          <Icon size={17} />
        </span>
      </div>
      <div className={`kpi-value kpi-value-${valueTone}`}>{value}</div>
      <div className="kpi-footer">
        <div className="kpi-meta">
          {delta ? (
            <span className={`kpi-delta kpi-delta-${delta.tone}`}>
              {delta.tone === 'positive' ? (
                <ArrowUpRight size={13} />
              ) : delta.tone === 'negative' ? (
                <ArrowDownRight size={13} />
              ) : (
                <Minus size={13} />
              )}
              {delta.label}
            </span>
          ) : null}
          {footnote ? <span className="kpi-footnote">{footnote}</span> : null}
        </div>
        {sparkData ? <Sparkline values={sparkData} color={accent} /> : null}
      </div>
    </article>
  )
}
