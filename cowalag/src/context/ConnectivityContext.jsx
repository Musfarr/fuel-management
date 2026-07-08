import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { getPendingCount } from '../lib/dataAccess'
import { syncPending } from '../lib/syncEngine'

const ConnectivityContext = createContext(null)

export function ConnectivityProvider({ children }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingCount, setPendingCount] = useState(0)

  const refreshPendingCount = useCallback(async () => {
    try {
      setPendingCount(await getPendingCount())
    } catch {
      /* ignore */
    }
  }, [])

  const runSync = useCallback(async () => {
    if (!navigator.onLine) return { synced: 0, failed: 0, skipped: 0 }
    try {
      const result = await syncPending()
      await refreshPendingCount()
      return result
    } catch {
      // Sync engine should never throw, but guard anyway so the interval
      // doesn't die silently.
      await refreshPendingCount()
      return { synced: 0, failed: 0, skipped: 0 }
    }
  }, [refreshPendingCount])

  useEffect(() => {
    refreshPendingCount()

    const handleOnline = () => {
      setIsOnline(true)
      runSync()
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Attempt an initial sync in case we loaded while online with a backlog.
    runSync()

    // Periodic retry while the app is open.
    const interval = setInterval(() => {
      if (navigator.onLine) runSync()
    }, 30000)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(interval)
    }
  }, [runSync, refreshPendingCount])

  const value = {
    isOnline,
    pendingCount,
    setPendingCount,
    refreshPendingCount,
    runSync,
  }

  return <ConnectivityContext.Provider value={value}>{children}</ConnectivityContext.Provider>
}

export function useConnectivity() {
  const ctx = useContext(ConnectivityContext)
  if (!ctx) throw new Error('useConnectivity must be used within ConnectivityProvider')
  return ctx
}
