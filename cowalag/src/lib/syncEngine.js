import { db } from './db'
import { createFuelTransaction } from './supabaseQueries'

let syncing = false

// Flush all queued (offline) transactions to Supabase.
// Returns { synced, failed }.
export async function syncPending() {
  if (syncing || !navigator.onLine) return { synced: 0, failed: 0 }
  syncing = true

  let synced = 0
  let failed = 0

  try {
    const pending = await db.pendingTransactions.toArray()

    for (const item of pending) {
      // Strip local-only fields before sending to Supabase.
      const { localId, sync_status, ...payload } = item
      try {
        await createFuelTransaction({ ...payload, sync_status: 'synced' })
        await db.pendingTransactions.delete(localId)
        synced += 1
      } catch {
        failed += 1
      }
    }
  } finally {
    syncing = false
  }

  return { synced, failed }
}
