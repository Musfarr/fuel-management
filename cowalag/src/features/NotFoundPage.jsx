import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="empty-state" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <h1 style={{ fontSize: '3rem', color: 'var(--cowal-muted)' }}>404</h1>
      <p className="mb-3">Page not found</p>
      <Link to="/dashboard" className="btn btn-primary">Back to Dashboard</Link>
    </div>
  )
}
