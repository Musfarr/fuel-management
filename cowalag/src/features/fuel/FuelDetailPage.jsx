import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { fetchFuelTransaction, deleteFuelTransaction } from '../../lib/supabaseQueries'
import { PageHeader } from '../../components/ui/PageHeader'
import { DirectionBadge, SyncBadge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { ErrorState } from '../../components/ui/EmptyState'
import { formatLitres, formatDate, formatNumber, getDirection } from '../../lib/format'
import { ROLES } from '../../lib/constants'

export default function FuelDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { role } = useAuth()
  const toast = useToast()
  const [txn, setTxn] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchFuelTransaction(id)
        setTxn(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const handleDelete = async () => {
    try {
      await deleteFuelTransaction(id)
      toast.success('Entry deleted')
      navigate('/fuel')
    } catch (err) {
      toast.error(`Failed to delete: ${err.message}`)
    }
  }

  if (loading) return <Spinner className="py-5" />
  if (error) return <ErrorState message={error} />
  if (!txn) return <ErrorState message="Transaction not found" />

  const canEdit = role === ROLES.ADMIN || role === ROLES.MANAGER

  return (
    <div>
      <PageHeader
        title="Transaction Detail"
        breadcrumb={
          <li className="breadcrumb-item"><Link to="/fuel">History</Link></li>
        }
        actions={
          canEdit && (
            <>
              {!confirmDelete ? (
                <button className="btn btn-outline-danger" onClick={() => setConfirmDelete(true)}>Delete</button>
              ) : (
                <>
                  <span className="text-danger small">Are you sure?</span>
                  <button className="btn btn-danger btn-sm" onClick={handleDelete}>Yes, delete</button>
                  <button className="btn btn-outline-secondary btn-sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
                </>
              )}
            </>
          )
        }
      />

      <div className="card">
        <div className="card-body">
          <div className="d-flex align-items-center gap-3 mb-4">
            <DirectionBadge direction={getDirection(txn)} />
            <SyncBadge status={txn.sync_status} />
            <span className="text-muted ms-auto">{formatDate(txn.date)}</span>
          </div>

          <div className="row g-3">
            <div className="col-md-6">
              <dl className="row mb-0">
                <dt className="col-5 text-muted">Fuel Site</dt>
                <dd className="col-7">{txn.fuel_sites?.name || '—'}</dd>

                <dt className="col-5 text-muted">Vehicle / Machine</dt>
                <dd className="col-7">{txn.vehicles?.name || '—'}</dd>

                <dt className="col-5 text-muted">Contractor</dt>
                <dd className="col-7">{txn.contractors?.name || '—'}</dd>

                <dt className="col-5 text-muted">Signed By</dt>
                <dd className="col-7">{txn.profiles?.full_name || '—'}</dd>
              </dl>
            </div>
            <div className="col-md-6">
              <dl className="row mb-0">
                <dt className="col-5 text-muted">Meter Start</dt>
                <dd className="col-7 tabular-nums">{formatNumber(txn.meter_start, 1)}</dd>

                <dt className="col-5 text-muted">Meter Finish</dt>
                <dd className="col-7 tabular-nums">{formatNumber(txn.meter_finish, 1)}</dd>

                <dt className="col-5 text-muted">Total</dt>
                <dd className="col-7 tabular-nums fw-bold">{formatLitres(txn.total)}</dd>

                {txn.fuel_in != null && (
                  <>
                    <dt className="col-5 text-muted">Fuel In</dt>
                    <dd className="col-7 tabular-nums">{formatLitres(txn.fuel_in)}</dd>
                  </>
                )}

                <dt className="col-5 text-muted">KM / Hours</dt>
                <dd className="col-7 tabular-nums">{formatNumber(txn.km_or_hours, 1)}</dd>
              </dl>
            </div>
            <div className="col-12">
              <dl className="row mb-0">
                <dt className="col-md-2 text-muted">Activity Code</dt>
                <dd className="col-md-10">
                  {txn.activity_codes ? `${txn.activity_codes.code} — ${txn.activity_codes.label}` : '—'}
                </dd>

                <dt className="col-md-2 text-muted">Purpose</dt>
                <dd className="col-md-10">{txn.purpose || '—'}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
