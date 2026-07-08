import { useConnectivity } from '../../context/ConnectivityContext'

export function OfflineBanner() {
  const { isOnline, pendingCount } = useConnectivity()

  if (isOnline && pendingCount === 0) return null

  if (!isOnline) {
    return (
      <div className="offline-banner">
        You're offline. Entries will sync automatically when connection returns.
      </div>
    )
  }

  if (pendingCount > 0) {
    return (
      <div className="offline-banner" style={{ backgroundColor: 'var(--cowal-info)' }}>
        Syncing {pendingCount} pending {pendingCount === 1 ? 'entry' : 'entries'}…
      </div>
    )
  }

  return null
}
