import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '../../lib/constants'
import { useAuth } from '../../context/AuthContext'
import { Icon } from '../ui/Icon'

export function Sidebar() {
  const { role } = useAuth()

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role))

  return (
    <aside className="app-sidebar d-none d-lg-flex flex-column position-fixed top-0 start-0" style={{ width: 240, height: '100vh' }}>
      <div className="sidebar-brand d-flex align-items-center gap-2">
        <img src="/logo-cowal.svg" alt="Cowal Agriculture" />
      </div>
      <nav className="nav flex-column flex-grow-1 overflow-auto py-2">
        {visibleItems.map((item) => (
          <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-top border-secondary border-opacity-10">
        <small className="text-secondary opacity-75">Cowal Fuel Management</small>
      </div>
    </aside>
  )
}

export function BottomNav() {
  const { role } = useAuth()
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role)).slice(0, 5)

  return (
    <nav className="bottom-nav">
      {visibleItems.map((item) => (
        <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-item-mobile ${isActive ? 'active' : ''}`}>
          <Icon name={item.icon} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
