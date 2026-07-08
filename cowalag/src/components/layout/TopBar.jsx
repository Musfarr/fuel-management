import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { useConnectivity } from '../../context/ConnectivityContext'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import { Icon } from '../ui/Icon'
import { ROLE_LABELS } from '../../lib/constants'

export function TopBar() {
  const { profile, signOut } = useAuth()
  const { isMultiFarm, activeFarmId, switchFarm, farms } = useFarm()
  const { isOnline, pendingCount } = useConnectivity()
  const { canInstall, promptInstall } = usePwaInstall()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="app-topbar d-flex align-items-center px-3 gap-3">
      <div className="d-lg-none">
        <img src="/logo-cowal.svg" alt="Cowal" style={{ height: 32 }} />
      </div>

      <div className="flex-grow-1">
        {isMultiFarm && farms.length > 0 && (
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto' }}
            value={activeFarmId ?? ''}
            onChange={(e) => switchFarm(e.target.value || null)}
          >
            <option value="">All Farms</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        )}
        {isMultiFarm && farms.length === 0 && (
          <button className="btn btn-sm btn-outline-primary" onClick={() => navigate('/admin/farms')}>
            + Create a Farm
          </button>
        )}
        {!isMultiFarm && profile?.farms && (
          <span className="fw-semibold text-muted small">
            {profile.farms.name}
          </span>
        )}
        {!isMultiFarm && !profile?.farms && (
          <span className="text-warning small">No farm assigned — contact admin</span>
        )}
      </div>

      <div className="d-flex align-items-center gap-2">
        {canInstall && (
          <button className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1" onClick={promptInstall} title="Install app to your device">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
            </svg>
            <span className="d-none d-sm-inline">Install</span>
          </button>
        )}
        <div className="d-flex align-items-center gap-1 small">
          {isOnline ? (
            <span className="text-success d-flex align-items-center gap-1">
              <Icon name="wifi" />
              <span className="d-none d-sm-inline">Online</span>
            </span>
          ) : (
            <span className="text-warning d-flex align-items-center gap-1">
              <Icon name="wifiOff" />
              <span className="d-none d-sm-inline">Offline{pendingCount > 0 ? ` (${pendingCount})` : ''}</span>
            </span>
          )}
        </div>

        <div className="dropdown">
          <button className="btn btn-sm btn-outline-secondary dropdown-toggle d-flex align-items-center gap-2" data-bs-toggle="dropdown">
            <span className="d-none d-sm-inline">{profile?.full_name || 'User'}</span>
            <span className="d-sm-none">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="4" />
                <path strokeLinecap="round" d="M4 20a8 8 0 0116 0" />
              </svg>
            </span>
          </button>
          <ul className="dropdown-menu dropdown-menu-end">
            <li className="px-3 py-1 small text-muted">
              {profile?.full_name}<br />
              <span className="badge bg-primary">{ROLE_LABELS[profile?.role] || profile?.role}</span>
            </li>
            <li><hr className="dropdown-divider" /></li>
            <li><button className="dropdown-item" onClick={() => navigate('/settings')}>Settings</button></li>
            <li><button className="dropdown-item text-danger" onClick={handleSignOut}>Sign out</button></li>
          </ul>
        </div>
      </div>
    </div>
  )
}
