import type { ReactNode } from 'react'

interface PageHeaderProps {
  kicker?: string
  title: string
  subtitle: string
  actions?: ReactNode
  meta?: ReactNode
}

export function PageHeader({ kicker, title, subtitle, actions, meta }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-heading">
        {kicker ? <span className="page-kicker">{kicker}</span> : null}
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {meta ? <div className="page-meta">{meta}</div> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  )
}
