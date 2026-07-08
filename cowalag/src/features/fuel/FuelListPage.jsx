import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { useConnectivity } from '../../context/ConnectivityContext'
import { getFuelSites, getVehicles, getPendingTransactions, getFuelTransactions } from '../../lib/dataAccess'
import { PageHeader } from '../../components/ui/PageHeader'
import { DirectionBadge, SyncBadge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { formatLitres, formatDate, getDirection } from '../../lib/format'
import { ROLES, DIRECTION } from '../../lib/constants'

export default function FuelListPage() {
  const { profile, role, user } = useAuth()
  const { activeFarmId } = useFarm()
  const { isOnline } = useConnectivity()
  const navigate = useNavigate()

  const [transactions, setTransactions] = useState([])
  const [sites, setSites] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [filters, setFilters] = useState({
    siteId: '',
    vehicleId: '',
    direction: '',
    startDate: '',
    endDate: '',
  })

  const farmId = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)

    // Reference data (offline-capable) — needed to label pending entries.
    let siteList = []
    let vehicleList = []
    try {
      [siteList, vehicleList] = await Promise.all([getFuelSites(farmId), getVehicles(farmId)])
      setSites(siteList)
      setVehicles(vehicleList)
    } catch {
      /* ignore ref load errors */
    }

    // Pending offline entries, enriched with names + a synthetic flag.
    let pending = []
    try {
      const raw = await getPendingTransactions(farmId)
      pending = raw
        .filter((t) => (role === ROLES.STAFF ? t.signed_by_user_id === user.id : true))
        .map((t) => ({
          ...t,
          id: `pending-${t.localId}`,
          isPending: true,
          sync_status: 'pending',
          fuel_sites: { name: siteList.find((s) => s.id === t.fuel_site_id)?.name || '' },
          vehicles: { name: vehicleList.find((v) => v.id === t.vehicle_id)?.name || '' },
        }))
    } catch {
      /* ignore */
    }

    try {
      const params = { farmId }
      if (role === ROLES.STAFF) params.signedBy = user.id
      if (filters.siteId) params.siteId = filters.siteId
      if (filters.vehicleId) params.vehicleId = filters.vehicleId
      if (filters.direction) params.direction = filters.direction
      if (filters.startDate) params.startDate = filters.startDate
      if (filters.endDate) params.endDate = filters.endDate

      // Gateway: online -> Supabase (+cache); offline -> cached rows. Never throws for network.
      const { data } = await getFuelTransactions(params)
      setTransactions([...pending, ...(data || [])])
    } catch (err) {
      // Only reached on unexpected local errors — still show pending entries.
      if (pending.length > 0) setTransactions(pending)
      else setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [farmId, role, user?.id, filters])

  useEffect(() => {
    if (farmId) load()
    else { setLoading(false); setTransactions([]) }
  }, [farmId, load])

  const exportCSV = () => {
    const headers = ['Date', 'Direction', 'Site', 'Vehicle', 'Meter Start', 'Meter Finish', 'Total (L)', 'Fuel In (L)', 'KM/HR', 'Code', 'Purpose', 'Signed By', 'Contractor', 'Sync Status']
    const rows = transactions.map((t) => [
      formatDate(t.date),
      getDirection(t),
      t.fuel_sites?.name || '',
      t.vehicles?.name || '',
      t.meter_start || '',
      t.meter_finish || '',
      t.total || '',
      t.fuel_in || '',
      t.km_or_hours || '',
      t.activity_codes ? `${t.activity_codes.code} ${t.activity_codes.label}` : '',
      t.purpose || '',
      t.profiles?.full_name || '',
      t.contractors?.name || '',
      t.sync_status || 'synced',
    ])
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fuel-transactions-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <PageHeader
        title="Fuel History"
        actions={
          <>
            <button className="btn btn-outline-primary" onClick={exportCSV} disabled={transactions.length === 0}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-1">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
              </svg>
              Export CSV
            </button>
            <Link to="/fuel/new" className="btn btn-primary">Log Fuel</Link>
          </>
        }
      />

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-2">
              <select className="form-select form-select-sm" value={filters.siteId} onChange={(e) => setFilters({ ...filters, siteId: e.target.value })}>
                <option value="">All Sites</option>
                {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select form-select-sm" value={filters.vehicleId} onChange={(e) => setFilters({ ...filters, vehicleId: e.target.value })}>
                <option value="">All Vehicles</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select form-select-sm" value={filters.direction} onChange={(e) => setFilters({ ...filters, direction: e.target.value })}>
                <option value="">All Directions</option>
                <option value={DIRECTION.IN}>Fuel In</option>
                <option value={DIRECTION.OUT}>Fuel Out</option>
              </select>
            </div>
            <div className="col-md-2">
              <input type="date" className="form-control form-control-sm" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
            </div>
            <div className="col-md-2">
              <input type="date" className="form-control form-control-sm" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
            </div>
            <div className="col-md-2">
              <button className="btn btn-outline-secondary btn-sm w-100" onClick={() => setFilters({ siteId: '', vehicleId: '', direction: '', startDate: '', endDate: '' })}>
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading && isOnline ? (
        <Spinner className="py-5" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : transactions.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              title="No fuel transactions"
              message="No entries match your filters. Try adjusting or log a new entry."
              action={<Link to="/fuel/new" className="btn btn-primary">Log Fuel</Link>}
            />
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Dir</th>
                    <th>Site</th>
                    <th>Vehicle</th>
                    <th className="text-end">Total</th>
                    <th>Code</th>
                    <th>By</th>
                    <th>Sync</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id} className={t.isPending ? '' : 'clickable-row'} onClick={() => { if (!t.isPending) navigate(`/fuel/${t.id}`) }}>
                      <td className="tabular-nums">{formatDate(t.date)}</td>
                      <td><DirectionBadge direction={getDirection(t)} /></td>
                      <td>{t.fuel_sites?.name || '—'}</td>
                      <td>{t.vehicles?.name || '—'}</td>
                      <td className="text-end tabular-nums">{formatLitres(t.total)}</td>
                      <td>{t.activity_codes ? `${t.activity_codes.code}` : '—'}</td>
                      <td className="small">{t.profiles?.full_name || '—'}</td>
                      <td><SyncBadge status={t.sync_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
