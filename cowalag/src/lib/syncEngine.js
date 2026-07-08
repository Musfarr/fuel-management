import { db } from './db'
import { createFuelTransaction } from './supabaseQueries'

const MAX_RETRIES = 5
const SYNC_ITEM_TIMEOUT_MS = 10000
const SYNC_LOCK_TIMEOUT_MS = 60000

// NOT NULL columns in fuel_transactions — items missing these can never sync.
const NOT_NULL_FIELDS = ['farm_id', 'fuel_site_id', 'date']

let syncing = false
let syncStartedAt = 0

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('sync-timeout')), ms)
    promise.then(
      (val) => { clearTimeout(timer); resolve(val) },
      (err) => { clearTimeout(timer); reject(err) },
    )
  })
}

function hasNullFields(item) {
  return NOT_NULL_FIELDS.some(
    (f) => item[f] === null || item[f] === undefined || item[f] === '',
  )
}

// Flush all queued (offline) transactions to Supabase.
// Returns { synced, failed, skipped }.
export async function syncPending() {
  // Guard: if a previous sync is stuck (lock held too long), force-reset it.
  if (syncing) {
    if (Date.now() - syncStartedAt > SYNC_LOCK_TIMEOUT_MS) {
      syncing = false
    } else {
      return { synced: 0, failed: 0, skipped: 0 }
    }
  }
  if (!navigator.onLine) return { synced: 0, failed: 0, skipped: 0 }

  syncing = true
  syncStartedAt = Date.now()

  let synced = 0
  let failed = 0
  let skipped = 0

  try {
    const pending = await db.pendingTransactions.toArray()

    for (const item of pending) {
      // Skip items that have exceeded the retry limit — they need manual fixup.
      if ((item.retry_count || 0) >= MAX_RETRIES) {
        skipped += 1
        continue
      }

      // Skip items missing NOT NULL fields — they will always fail.
      // Mark them as permanently failed so they stop being retried.
      if (hasNullFields(item)) {
        await db.pendingTransactions.update(item.localId, {
          retry_count: MAX_RETRIES,
          last_error: 'Missing required field(s) — cannot sync',
        })
        skipped += 1
        continue
      }

      // Strip local-only fields before sending to Supabase.
      const { localId, sync_status, retry_count, last_error, ...payload } = item
      try {
        await withTimeout(
          createFuelTransaction({ ...payload, sync_status: 'synced' }),
          SYNC_ITEM_TIMEOUT_MS,
        )
        await db.pendingTransactions.delete(localId)
        synced += 1
      } catch (err) {
        failed += 1
        // Record the failure so we can skip permanently broken items.
        await db.pendingTransactions.update(localId, {
          retry_count: (item.retry_count || 0) + 1,
          last_error: err.message || String(err),
        })
      }
    }
  } finally {
    syncing = false
  }

  return { synced, failed, skipped }
}
