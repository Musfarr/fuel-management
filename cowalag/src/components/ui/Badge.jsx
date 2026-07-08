import { DIRECTION_LABELS, SYNC_STATUS } from '../../lib/constants'

export function DirectionBadge({ direction }) {
  const cls = direction === 'in' ? 'badge-fuel-in' : 'badge-fuel-out'
  return <span className={`badge rounded-pill ${cls}`}>{DIRECTION_LABELS[direction] || direction}</span>
}

export function SyncBadge({ status }) {
  if (status === SYNC_STATUS.PENDING) {
    return <span className="badge rounded-pill badge-sync-pending">Pending</span>
  }
  if (status === SYNC_STATUS.ERROR) {
    return <span className="badge rounded-pill badge-sync-error">Error</span>
  }
  return <span className="badge rounded-pill badge-synced">Synced</span>
}

export function RoleBadge({ role }) {
  const labels = { admin: 'Admin', manager: 'Manager', staff: 'Staff' }
  const cls = {
    admin: 'bg-primary',
    manager: 'bg-secondary',
    staff: 'bg-light text-dark',
  }
  return <span className={`badge ${cls[role] || 'bg-light text-dark'}`}>{labels[role] || role}</span>
}
