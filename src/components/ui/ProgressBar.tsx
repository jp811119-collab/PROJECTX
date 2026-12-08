interface ProgressBarProps {
  value: number
  color?: string
  tone?: 'positive' | 'warning' | 'negative' | 'neutral'
  size?: 'sm' | 'md'
  showOverflowMarker?: boolean
}

export function ProgressBar({
  value,
  color,
  tone = 'positive',
  size = 'md',
  showOverflowMarker = false,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(value, 100))
  return (
    <div className={`progress progress-${size}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <span
        className={`progress-fill progress-${tone}`}
        style={{
          width: `${clamped}%`,
          backgroundColor: color,
        }}
      />
      {showOverflowMarker && value > 100 ? <span className="progress-overflow" /> : null}
    </div>
  )
}
