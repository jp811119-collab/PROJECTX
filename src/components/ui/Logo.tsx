export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="logo-mark"
    >
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#aurum-mark-bg)" />
      <rect x="1" y="1" width="38" height="38" rx="11" stroke="url(#aurum-mark-border)" strokeWidth="1" />
      <path d="M20 7.5 31 28.5h-5.4l-2.2-4.4h-6.8l-2.2 4.4H9L20 7.5Z" fill="#F7D999" />
      <path d="m20 15.4-3.2 5.6h6.4L20 15.4Z" fill="#0B1117" />
      <path d="M15.5 30.4h9" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
      <defs>
        <linearGradient id="aurum-mark-bg" x1="7" y1="5" x2="34" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1D2A37" />
          <stop offset="1" stopColor="#0D141C" />
        </linearGradient>
        <linearGradient id="aurum-mark-border" x1="5" y1="2" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2C879" stopOpacity="0.7" />
          <stop offset="1" stopColor="#F2C879" stopOpacity="0.08" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`.trim()}>
      <LogoMark />
      {!compact ? (
        <div className="brand-text">
          <span className="brand-name">Aurum</span>
          <span className="brand-tagline">Private ledger</span>
        </div>
      ) : null}
    </div>
  )
}
