import type { ReactNode } from 'react'
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock3 } from 'lucide-react'
import type { TransactionStatus, TransactionType } from '../../types'

export function Badge({
  children,
  tone = 'neutral',
  dot,
  className = '',
}: {
  children: ReactNode
  tone?: 'positive' | 'negative' | 'warning' | 'info' | 'violet' | 'neutral'
  dot?: boolean
  className?: string
}) {
  return (
    <span className={`badge badge-${tone} ${className}`.trim()}>
      {dot ? <span className="badge-dot" /> : null}
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: TransactionStatus }) {
  return (
    <span className={`status-badge ${status === 'pago' ? 'status-paid' : 'status-pending'}`}>
      {status === 'pago' ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
      {status === 'pago' ? 'Pago' : 'Pendente'}
    </span>
  )
}

export function TypeBadge({ type }: { type: TransactionType }) {
  return (
    <span className={`type-badge ${type === 'receita' ? 'type-income' : 'type-expense'}`}>
      {type === 'receita' ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
      {type === 'receita' ? 'Receita' : 'Despesa'}
    </span>
  )
}

export function ClassBadge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="class-badge"
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
        borderColor: `color-mix(in srgb, ${color} 26%, transparent)`,
      }}
    >
      <span className="class-badge-dot" style={{ backgroundColor: color }} />
      {label}
    </span>
  )
}
