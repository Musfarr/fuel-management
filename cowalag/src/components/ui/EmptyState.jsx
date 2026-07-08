export function EmptyState({ icon, title, message, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="mb-2">{icon}</div>}
      <h5 className="mb-1">{title || 'Nothing here yet'}</h5>
      {message && <p className="mb-3">{message}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: 48, height: 48, color: 'var(--cowal-danger)' }}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
      </svg>
      <h5 className="mb-1">Something went wrong</h5>
      <p className="mb-3">{message || 'An unexpected error occurred.'}</p>
      {onRetry && (
        <button className="btn btn-outline-primary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
