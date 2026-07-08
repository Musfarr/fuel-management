import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { useConnectivity } from '../../context/ConnectivityContext'
import { getFuelSites, getPendingTransactions, getFuelTransactions } from '../../lib/dataAccess'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatCard } from '../../components/ui/StatCard'
import { DirectionBadge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { formatLitres, formatDate, getDirection } from '../../lib/format'
import { ROLES } from '../../lib/constants'

export default function DashboardPage() {
  const { profile, role } = useAuth()
  const { activeFarmId } = useFarm()
  const { isOnline } = useConnectivity()
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      const farmFilter = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id
      setLoading(true)
      setError(null)

      try {
        const sitesData = await getFuelSites(farmFilter)
        setSites(sitesData || [])
      } catch {
        /* ignore */
      }

      let pending = []
      try {
        const raw = await getPendingTransactions(farmFilter)
        pending = raw.map((t) => ({ ...t, id: `pending-${t.localId}`, isPending: true, sync_status: 'pending' }))
      } catch {
        /* ignore */
      }

      try {
        // Gateway: online -> Supabase (+cache); offline -> cached rows.
        const { data: txns } = await getFuelTransactions({ farmId: farmFilter, limit: 10 })
        setTransactions([...pending, ...(txns || [])])
      } catch (err) {
        if (pending.length > 0) setTransactions(pending)
        else setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [activeFarmId, profile?.farm_id, role])

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]

  const monthTxns = transactions.filter((t) => t.date >= monthStart)
  const fuelOut = monthTxns.filter((t) => getDirection(t) === 'out').reduce((sum, t) => sum + Number(t.total || 0), 0)
  const fuelIn = monthTxns.filter((t) => getDirection(t) === 'in').reduce((sum, t) => sum + Number(t.fuel_in || 0), 0)

  if (loading && isOnline) return <Spinner className="py-5" />
  if (error) return <ErrorState message={error} />

  return (
    <div>
      <PageHeader
        title="Dashboard"
        actions={
          <Link to="/fuel/new" className="btn btn-primary btn-lg">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-1">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            Log Fuel
          </Link>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="Fuel Out (This Month)" value={formatLitres(fuelOut)} variant="green"
            icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12h18M3 6h18M3 18h18" /></svg>}
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Fuel In (This Month)" value={formatLitres(fuelIn)} variant="gold"
            icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12l7 7 7-7" /></svg>}
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Active Fuel Sites" value={sites.length}
            icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 7l9-4 9 4-9 4-9-4z" /></svg>}
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Entries (This Month)" value={monthTxns.length}
            icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span>Recent Transactions</span>
          <Link to="/fuel" className="btn btn-sm btn-outline-primary">View All</Link>
        </div>
        <div className="card-body p-0">
          {transactions.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              message="Start logging fuel transactions to see them here."
              action={<Link to="/fuel/new" className="btn btn-primary">Log First Entry</Link>}
            />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Direction</th>
                    <th>Site</th>
                    <th>Vehicle</th>
                    <th className="text-end">Total</th>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
