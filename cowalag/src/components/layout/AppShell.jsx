import { Outlet } from 'react-router-dom'
import { Sidebar, BottomNav } from './Sidebar'
import { TopBar } from './TopBar'
import { OfflineBanner } from './OfflineBanner'

export function AppShell() {
  return (
    <div className="d-flex">
      <Sidebar />
      <div className="flex-grow-1 app-main">
        <TopBar />
        <OfflineBanner />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
