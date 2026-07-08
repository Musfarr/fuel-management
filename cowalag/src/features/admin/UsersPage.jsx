import { useState, useEffect, useCallback } from 'react'
import { fetchAllProfiles, updateProfile, fetchFarms } from '../../lib/supabaseQueries'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { RoleBadge } from '../../components/ui/Badge'
import { useToast } from '../../context/ToastContext'
import { ROLES, ROLE_LABELS } from '../../lib/constants'

export default function UsersPage() {
  const [users, setUsers] = useState(null)
  const [farms, setFarms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [profiles, farmList] = await Promise.all([fetchAllProfiles(), fetchFarms()])
      setUsers(profiles || [])
      setFarms(farmList || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleAssignFarm = async (userId, farmId) => {
    setSavingId(userId)
    try {
      await updateProfile(userId, { farm_id: farmId || null })
      toast.success('Farm assigned')
      await load()
    } catch (err) {
      toast.error(`Failed: ${err.message}`)
    } finally {
      setSavingId(null)
    }
  }

  const handleRoleChange = async (userId, role) => {
    setSavingId(userId)
    try {
      await updateProfile(userId, { role })
      toast.success('Role updated')
      await load()
    } catch (err) {
      toast.error(`Failed: ${err.message}`)
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <Spinner className="py-5" />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div>
      <PageHeader title="User Management" />

      {(!users || users.length === 0) ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              title="No users found"
              message="Users will appear here after they sign up. You can assign farms and roles to each user."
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
                    <th>Name</th>
                    <th>Role</th>
                    <th>Farm</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="fw-semibold">{u.full_name || 'Unnamed'}</div>
                        <small className="text-muted">{u.id.slice(0, 8)}…</small>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: 'auto' }}
                          value={u.role || 'staff'}
                          disabled={savingId === u.id}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value={ROLES.ADMIN}>{ROLE_LABELS.admin}</option>
                          <option value={ROLES.MANAGER}>{ROLE_LABELS.manager}</option>
                          <option value={ROLES.STAFF}>{ROLE_LABELS.staff}</option>
                        </select>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: 'auto' }}
                          value={u.farm_id || ''}
                          disabled={savingId === u.id}
                          onChange={(e) => handleAssignFarm(u.id, e.target.value)}
                        >
                          <option value="">No farm</option>
                          {farms.map((f) => (
                            <option key={f.id} value={f.id}>{f.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <RoleBadge role={u.role} />
                        {savingId === u.id && (
                          <span className="spinner-border spinner-border-sm ms-2" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="alert alert-info mt-3">
        <strong>How it works:</strong> Assign a farm to each manager/staff user so they can see
        fuel sites, vehicles, and log transactions for that farm. Admin users can switch between
        all farms from the top bar.
      </div>
    </div>
  )
}
