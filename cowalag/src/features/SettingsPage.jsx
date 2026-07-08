import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { updateProfile } from '../lib/supabaseQueries'
import { PageHeader } from '../components/ui/PageHeader'
import { RoleBadge } from '../components/ui/Badge'
import { ROLE_LABELS } from '../lib/constants'

export default function SettingsPage() {
  const { profile, refreshProfile, user } = useAuth()
  const toast = useToast()
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateProfile(user.id, { full_name: fullName })
      await refreshProfile()
      toast.success('Profile updated')
    } catch (err) {
      toast.error(`Failed: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader title="Settings" />

      <div className="card mb-3">
        <div className="card-body">
          <h5 className="card-title mb-3">Profile</h5>
          <form onSubmit={handleSave}>
            <div className="mb-3">
              <label htmlFor="fullName" className="form-label">Full Name</label>
              <input
                id="fullName"
                type="text"
                className="form-control form-control-lg"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={user?.email || ''} disabled />
              <small className="text-muted">Email cannot be changed here.</small>
            </div>
            <div className="mb-3">
              <label className="form-label">Role</label>
              <div><RoleBadge role={profile?.role} /> <span className="text-muted ms-2">{ROLE_LABELS[profile?.role]}</span></div>
            </div>
            <div className="mb-3">
              <label className="form-label">Farm</label>
              <div className="text-muted">{profile?.farms?.name || 'No farm assigned'}</div>
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-2" />}
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h5 className="card-title">About</h5>
          <p className="text-muted mb-0">
            Cowal Fuel Management System · Works offline in the field, syncs automatically when online.
          </p>
        </div>
      </div>
    </div>
  )
}
