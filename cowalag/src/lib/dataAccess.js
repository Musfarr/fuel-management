import { db, cacheCollection, readCachedByFarm, readCachedAll } from './db'
import {
  fetchFuelSites,
  fetchVehicles,
  fetchActivityCodes,
  fetchContractors,
  fetchFarms,
  createFuelTransaction,
} from './supabaseQueries'

const isOnline = () => navigator.onLine

// ===== Reference data: online -> Supabase (and cache); offline -> cache =====

async function getRef({ table, farmId, remoteFetch, byFarm = true }) {
  if (isOnline()) {
    try {
      const rows = await remoteFetch(farmId)
      await cacheCollection(table, rows || [])
      return rows || []
    } catch {
      // fall through to cache on network error
    }
  }
  return byFarm ? readCachedByFarm(table, farmId) : readCachedAll(table)
}

export const getFuelSites = (farmId) =>
  getRef({ table: 'fuelSites', farmId, remoteFetch: fetchFuelSites })

export const getVehicles = (farmId) =>
  getRef({ table: 'vehicles', farmId, remoteFetch: fetchVehicles })

export const getActivityCodes = (farmId) =>
  getRef({ table: 'activityCodes', farmId, remoteFetch: fetchActivityCodes })

export const getContractors = (farmId) =>
  getRef({ table: 'contractors', farmId, remoteFetch: fetchContractors })

export const getFarms = () =>
  getRef({ table: 'farms', farmId: null, remoteFetch: fetchFarms, byFarm: false })

// Warm the cache for a farm so everything works offline later.
export async function primeCache(farmId) {
  if (!isOnline() || !farmId) return
  await Promise.all([
    getFuelSites(farmId),
    getVehicles(farmId),
    getActivityCodes(farmId),
    getContractors(farmId),
  ])
}

// ===== Fuel transactions: online -> Supabase; offline/error -> queue =====

export async function saveFuelTransaction(payload) {
  const record = { ...payload, offline_created_at: new Date().toISOString() }

  if (isOnline()) {
    try {
      const saved = await createFuelTransaction({ ...record, sync_status: 'synced' })
      return { saved, queued: false }
    } catch {
      // Network/insert failed — fall back to local queue.
    }
  }

  const localId = await db.pendingTransactions.add({ ...record, sync_status: 'pending' })
  return { saved: { ...record, localId, sync_status: 'pending' }, queued: true }
}

export async function getPendingTransactions(farmId) {
  const all = await db.pendingTransactions.toArray()
  const list = farmId ? all.filter((t) => t.farm_id === farmId) : all
  // Newest first, matching the remote ordering.
  return list.sort((a, b) => (b.offline_created_at || '').localeCompare(a.offline_created_at || ''))
}

export async function getPendingCount() {
  return db.pendingTransactions.count()
}
