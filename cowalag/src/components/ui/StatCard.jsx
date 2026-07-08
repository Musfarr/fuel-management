export function StatCard({ label, value, icon, variant = 'default' }) {
  const variantColors = {
    default: { bg: 'var(--cowal-surface)', text: 'var(--cowal-text)', accent: 'var(--cowal-green)' },
    green: { bg: 'var(--cowal-green-light)', text: 'var(--cowal-green-dark)', accent: 'var(--cowal-green)' },
    gold: { bg: 'var(--cowal-gold-light)', text: 'var(--cowal-gold-dark)', accent: 'var(--cowal-gold)' },
    danger: { bg: 'rgba(192,57,43,0.1)', text: 'var(--cowal-danger)', accent: 'var(--cowal-danger)' },
    warn: { bg: 'rgba(224,142,11,0.1)', text: 'var(--cowal-warn)', accent: 'var(--cowal-warn)' },
  }
  const c = variantColors[variant] || variantColors.default

  return (
    <div className="card stat-card h-100">
      <div className="card-body d-flex align-items-center gap-3">
        {icon && (
          <div
            className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{ width: 48, height: 48, backgroundColor: c.bg, color: c.accent }}
          >
            {icon}
          </div>
        )}
        <div>
          <div className="stat-value" style={{ color: c.text }}>{value}</div>
          <div className="stat-label">{label}</div>
        </div>
      </div>
    </div>
  )
}
