import { supabase } from '../supabaseClient'

// ===== Profiles =====
export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, farms(*)')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export async function fetchProfilesByFarm(farmId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('farm_id', farmId)
    .order('full_name')
  if (error) throw error
  return data
}

export async function fetchAllProfiles() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, farms(name)')
    .order('full_name')
  if (error) throw error
  return data
}

export async function updateProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()
  if (error) throw error
  return data
}

// ===== Farms =====
export async function fetchFarms() {
  const { data, error } = await supabase
    .from('farms')
    .select('*')
    .order('name')
  if (error) throw error
  return data
}

export async function createFarm(farmData) {
  const { data, error } = await supabase
    .from('farms')
    .insert(farmData)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateFarm(id, updates) {
  const { data, error } = await supabase
    .from('farms')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteFarm(id) {
  const { error } = await supabase.from('farms').delete().eq('id', id)
  if (error) throw error
}

// ===== Fuel Sites =====
export async function fetchFuelSites(farmId) {
  let query = supabase.from('fuel_sites').select('*').order('name')
  if (farmId) query = query.eq('farm_id', farmId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function createFuelSite(siteData) {
  const { data, error } = await supabase
    .from('fuel_sites')
    .insert(siteData)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateFuelSite(id, updates) {
  const { data, error } = await supabase
    .from('fuel_sites')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteFuelSite(id) {
  const { error } = await supabase.from('fuel_sites').delete().eq('id', id)
  if (error) throw error
}

// ===== Vehicles =====
export async function fetchVehicles(farmId) {
  let query = supabase.from('vehicles').select('*').order('name')
  if (farmId) query = query.eq('farm_id', farmId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function createVehicle(vehicleData) {
  const { data, error } = await supabase
    .from('vehicles')
    .insert(vehicleData)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateVehicle(id, updates) {
  const { data, error } = await supabase
    .from('vehicles')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteVehicle(id) {
  const { error } = await supabase.from('vehicles').delete().eq('id', id)
  if (error) throw error
}

// ===== Activity Codes =====
export async function fetchActivityCodes(farmId) {
  let query = supabase.from('activity_codes').select('*').order('code')
  if (farmId) query = query.eq('farm_id', farmId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function createActivityCode(codeData) {
  const { data, error } = await supabase
    .from('activity_codes')
    .insert(codeData)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateActivityCode(id, updates) {
  const { data, error } = await supabase
    .from('activity_codes')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteActivityCode(id) {
  const { error } = await supabase.from('activity_codes').delete().eq('id', id)
  if (error) throw error
}

// ===== Contractors =====
export async function fetchContractors(farmId) {
  let query = supabase.from('contractors').select('*').order('name')
  if (farmId) query = query.eq('farm_id', farmId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function createContractor(contractorData) {
  const { data, error } = await supabase
    .from('contractors')
    .insert(contractorData)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateContractor(id, updates) {
  const { data, error } = await supabase
    .from('contractors')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteContractor(id) {
  const { error } = await supabase.from('contractors').delete().eq('id', id)
  if (error) throw error
}

// ===== Fuel Transactions =====
export async function fetchFuelTransactions({ farmId, siteId, vehicleId, direction, startDate, endDate, signedBy, limit, offset } = {}) {
  let query = supabase
    .from('fuel_transactions')
    .select('*, fuel_sites(name), vehicles(name), activity_codes(code, label), profiles(full_name), contractors(name)', { count: 'exact' })
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (farmId) query = query.eq('farm_id', farmId)
  if (siteId) query = query.eq('fuel_site_id', siteId)
  if (vehicleId) query = query.eq('vehicle_id', vehicleId)
  if (direction === 'in') query = query.not('fuel_in', 'is', null)
  if (direction === 'out') query = query.is('fuel_in', null)
  if (signedBy) query = query.eq('signed_by_user_id', signedBy)
  if (startDate) query = query.gte('date', startDate)
  if (endDate) query = query.lte('date', endDate)
  if (limit) query = query.limit(limit)
  if (offset) query = query.range(offset, offset + limit - 1)

  const { data, error, count } = await query
  if (error) throw error
  return { data, count }
}

export async function fetchFuelTransaction(id) {
  const { data, error } = await supabase
    .from('fuel_transactions')
    .select('*, fuel_sites(name), vehicles(name, type), activity_codes(code, label), profiles(full_name), contractors(name)')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function createFuelTransaction(txnData) {
  const { data, error } = await supabase
    .from('fuel_transactions')
    .insert(txnData)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateFuelTransaction(id, updates) {
  const { data, error } = await supabase
    .from('fuel_transactions')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteFuelTransaction(id) {
  const { error } = await supabase.from('fuel_transactions').delete().eq('id', id)
  if (error) throw error
}

// ===== Monthly Site Summaries =====
export async function fetchMonthlySummaries(siteId) {
  const { data, error } = await supabase
    .from('monthly_site_summaries')
    .select('*')
    .eq('fuel_site_id', siteId)
    .order('month', { ascending: false })
  if (error) throw error
  return data
}

export async function createMonthlySummary(summaryData) {
  const { data, error } = await supabase
    .from('monthly_site_summaries')
    .insert(summaryData)
    .select()
    .single()
  if (error) throw error
  return data
}
