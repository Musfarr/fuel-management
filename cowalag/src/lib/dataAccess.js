import { db, cacheCollection, readCachedByFarm, readCachedAll } from './db'
import {
  fetchFuelSites,
  fetchVehicles,
  fetchActivityCodes,
  fetchContractors,
  fetchFarms,
  fetchFuelTransactions,
  createFuelTransaction,
} from './supabaseQueries'

const isOnline = () => navigator.onLine

// Reject a promise if it takes longer than `ms` — prevents the UI hanging on
// spinners when the network reports "online" but the server is unreachable.
const NETWORK_TIMEOUT_MS = 6000
function withTimeout(promise, ms = NETWORK_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('network-timeout')), ms)
    promise.then(
      (val) => { clearTimeout(timer); resolve(val) },
      (err) => { clearTimeout(timer); reject(err) },
    )
  })
}

// ===== Reference data: online -> Supabase (and cache); offline -> cache =====

async function getRef({ table, farmId, remoteFetch, byFarm = true }) {
  if (isOnline()) {
    try {
      const rows = await withTimeout(remoteFetch(farmId))
      await cacheCollection(table, rows || [])
      return rows || []
    } catch {
      // fall through to cache on network error / timeout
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
    // Cache recent transactions so History/Dashboard render offline.
    getFuelTransactions({ farmId, limit: 200 }),
  ])
}

// ===== Fuel transactions: online -> Supabase; offline/error -> queue =====

// Validate required (NOT NULL) fields before saving/queueing.
// Matches DB constraints: farm_id, fuel_site_id, date are NOT NULL.
const REQUIRED_FIELDS = ['farm_id', 'fuel_site_id', 'date']
function validatePayload(payload) {
  for (const field of REQUIRED_FIELDS) {
    if (payload[field] === null || payload[field] === undefined || payload[field] === '') {
      return `Missing required field: ${field}`
    }
  }
  return null
}

export async function saveFuelTransaction(payload) {
  const validationError = validatePayload(payload)
  if (validationError) {
    throw new Error(validationError)
  }

  const record = { ...payload, offline_created_at: new Date().toISOString() }

  if (isOnline()) {
    try {
      const saved = await withTimeout(createFuelTransaction({ ...record, sync_status: 'synced' }))
      // Keep the local cache in sync so it appears immediately offline later.
      try { await cacheCollection('transactions', [saved]) } catch { /* ignore */ }
      return { saved, queued: false }
    } catch {
      // Network/insert failed or timed out — fall back to local queue.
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
  // Only count items that haven't exceeded the retry limit.
  const all = await db.pendingTransactions.toArray()
  return all.filter((t) => (t.retry_count || 0) < 5).length
}

// ===== Fuel transaction reads: online -> Supabase (+cache); offline -> cache =====

function applyFilters(rows, params = {}) {
  const { siteId, vehicleId, direction, startDate, endDate, signedBy, limit } = params
  let out = rows.filter((t) => {
    if (siteId && t.fuel_site_id !== siteId) return false
    if (vehicleId && t.vehicle_id !== vehicleId) return false
    if (direction === 'in' && (t.fuel_in === null || t.fuel_in === undefined)) return false
    if (direction === 'out' && t.fuel_in !== null && t.fuel_in !== undefined) return false
    if (signedBy && t.signed_by_user_id !== signedBy) return false
    if (startDate && (t.date || '') < startDate) return false
    if (endDate && (t.date || '') > endDate) return false
    return true
  })
  out = out.sort((a, b) => {
    const d = (b.date || '').localeCompare(a.date || '')
    return d !== 0 ? d : (b.created_at || '').localeCompare(a.created_at || '')
  })
  if (limit) out = out.slice(0, limit)
  return out
}

// Returns { data, fromCache }. Online results are cached for offline use.
export async function getFuelTransactions(params = {}) {
  const { farmId } = params

  if (isOnline()) {
    try {
      const { data } = await withTimeout(fetchFuelTransactions(params))
      const rows = data || []
      // Cache the enriched rows (keyed by id) for this farm for offline reads.
      if (rows.length) await cacheCollection('transactions', rows)
      return { data: rows, fromCache: false }
    } catch {
      // fall through to cache on network error / timeout
    }
  }

  const cached = await readCachedByFarm('transactions', farmId)
  return { data: applyFilters(cached, params), fromCache: true }
}
