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
