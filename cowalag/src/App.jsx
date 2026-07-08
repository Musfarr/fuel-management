import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { FarmProvider } from './context/FarmContext'
import { ConnectivityProvider } from './context/ConnectivityContext'
import { ToastProvider } from './context/ToastContext'
import { RequireAuth } from './components/guards/RequireAuth'
import { RequireRole } from './components/guards/RequireRole'
import { AppShell } from './components/layout/AppShell'
import LoginPage from './features/auth/LoginPage'
import DashboardPage from './features/dashboard/DashboardPage'
import FuelFormPage from './features/fuel/FuelFormPage'
import FuelListPage from './features/fuel/FuelListPage'
import FuelDetailPage from './features/fuel/FuelDetailPage'
import NotFoundPage from './features/NotFoundPage'
import PlaceholderPage from './features/PlaceholderPage'
import FarmsPage from './features/admin/FarmsPage'
import UsersPage from './features/admin/UsersPage'
import SettingsPage from './features/SettingsPage'
import FuelSitesPage from './features/reference/FuelSitesPage'
import VehiclesPage from './features/reference/VehiclesPage'
import ContractorsPage from './features/reference/ContractorsPage'
import ActivityCodesPage from './features/reference/ActivityCodesPage'

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ConnectivityProvider>
            <FarmProvider>
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route element={<RequireAuth><AppShell /></RequireAuth>}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/fuel/new" element={<FuelFormPage />} />
                  <Route path="/fuel" element={<FuelListPage />} />
                  <Route path="/fuel/:id" element={<FuelDetailPage />} />

                  <Route path="/sites" element={<RequireRole roles={['admin', 'manager']}><FuelSitesPage /></RequireRole>} />
                  <Route path="/vehicles" element={<RequireRole roles={['admin', 'manager']}><VehiclesPage /></RequireRole>} />
                  <Route path="/codes" element={<RequireRole roles={['admin', 'manager']}><ActivityCodesPage /></RequireRole>} />
                  <Route path="/contractors" element={<RequireRole roles={['admin', 'manager']}><ContractorsPage /></RequireRole>} />
                  <Route path="/reports" element={<RequireRole roles={['admin', 'manager']}><PlaceholderPage title="Reports" message="Reporting and CSV export coming soon." /></RequireRole>} />
                  <Route path="/reconciliation" element={<RequireRole roles={['admin', 'manager']}><PlaceholderPage title="Reconciliation" message="Tank reconciliation coming soon." /></RequireRole>} />

                  <Route path="/admin/users" element={<RequireRole roles={['admin']}><UsersPage /></RequireRole>} />
                  <Route path="/admin/farms" element={<RequireRole roles={['admin']}><FarmsPage /></RequireRole>} />

                  <Route path="/settings" element={<SettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </FarmProvider>
          </ConnectivityProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
