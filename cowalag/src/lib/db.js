import Dexie from 'dexie'

// Local offline database (IndexedDB via Dexie)
export const db = new Dexie('cowalag')

db.version(1).stores({
  // Queue of fuel transactions created while offline (or that failed to sync)
  // localId is the auto-incrementing primary key used to track queued items.
  pendingTransactions: '++localId, farm_id, offline_created_at',

  // Cached reference data so dropdowns work offline.
  // Keyed by real Supabase id, indexed by farm_id for filtered reads.
  fuelSites: 'id, farm_id',
  vehicles: 'id, farm_id',
  activityCodes: 'id, farm_id',
  contractors: 'id, farm_id',
  farms: 'id',
})

// v2: cache of already-synced fuel transactions so History/Dashboard render
// instantly offline (no spinner, no error screen).
db.version(2).stores({
  pendingTransactions: '++localId, farm_id, offline_created_at',
  fuelSites: 'id, farm_id',
  vehicles: 'id, farm_id',
  activityCodes: 'id, farm_id',
  contractors: 'id, farm_id',
  farms: 'id',
  transactions: 'id, farm_id, date, signed_by_user_id',
})

// v3: add retry_count + last_error to pending transactions so the sync engine
// can skip permanently failed items instead of looping forever.
db.version(3).stores({
  pendingTransactions: '++localId, farm_id, offline_created_at',
  fuelSites: 'id, farm_id',
  vehicles: 'id, farm_id',
  activityCodes: 'id, farm_id',
  contractors: 'id, farm_id',
  farms: 'id',
  transactions: 'id, farm_id, date, signed_by_user_id',
})

export async function cacheCollection(table, rows) {
  if (!Array.isArray(rows)) return
  await db.table(table).bulkPut(rows)
}

export async function readCachedByFarm(table, farmId) {
  if (farmId) {
    return db.table(table).where('farm_id').equals(farmId).toArray()
  }
  return db.table(table).toArray()
}

export async function readCachedAll(table) {
  return db.table(table).toArray()
}
