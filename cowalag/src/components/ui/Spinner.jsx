export function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'spinner-border-sm', md: '', lg: 'spinner-border-lg' }
  return (
    <div className={`d-flex justify-content-center align-items-center ${className}`}>
      <div className={`spinner-border text-primary ${sizes[size]}`} role="status">
        <span className="visually-hidden">Loading…</span>
      </div>
    </div>
  )
}

export function FullPageSpinner() {
  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
      <Spinner size="lg" />
    </div>
  )
}
