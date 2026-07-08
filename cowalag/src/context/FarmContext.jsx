import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { fetchFarms } from '../lib/supabaseQueries'
import { primeCache } from '../lib/dataAccess'

const FarmContext = createContext(null)

export function FarmProvider({ children }) {
  const { profile } = useAuth()
  const [activeFarmId, setActiveFarmId] = useState(null)
  const [farms, setFarms] = useState([])
  const [farmsLoaded, setFarmsLoaded] = useState(false)

  const isMultiFarm = profile?.role === 'admin'

  const refreshFarms = useCallback(async () => {
    try {
      const data = await fetchFarms()
      setFarms(data || [])
    } catch {
      setFarms([])
    } finally {
      setFarmsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (isMultiFarm) {
      refreshFarms()
    } else {
      setFarmsLoaded(true)
    }
  }, [isMultiFarm, refreshFarms])

  const effectiveFarmId = isMultiFarm
    ? activeFarmId
    : profile?.farm_id ?? null

  // Warm the offline cache whenever the active farm changes.
  useEffect(() => {
    if (effectiveFarmId) primeCache(effectiveFarmId)
  }, [effectiveFarmId])

  const switchFarm = useCallback((farmId) => {
    setActiveFarmId(farmId)
  }, [])

  const value = {
    activeFarmId: effectiveFarmId,
    isAllFarms: isMultiFarm && activeFarmId === null,
    isMultiFarm,
    switchFarm,
    farms,
    farmsLoaded,
    refreshFarms,
  }

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>
}

export function useFarm() {
  const ctx = useContext(FarmContext)
  if (!ctx) throw new Error('useFarm must be used within FarmProvider')
  return ctx
}
