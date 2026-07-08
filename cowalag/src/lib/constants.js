export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  STAFF: 'staff',
}

export const ROLE_LABELS = {
  admin: 'Admin / Office',
  manager: 'Farm Manager',
  staff: 'Farm Staff',
}

export const SYNC_STATUS = {
  SYNCED: 'synced',
  PENDING: 'pending',
  ERROR: 'error',
}

export const DIRECTION = {
  IN: 'in',
  OUT: 'out',
}

export const DIRECTION_LABELS = {
  in: 'Fuel In',
  out: 'Fuel Out',
}

export const DEFAULT_ACTIVITY_CODES = [
  { code: 1, label: 'R&M' },
  { code: 2, label: 'Levelling' },
  { code: 3, label: 'Mungbeans' },
  { code: 4, label: 'Chickpeas' },
  { code: 5, label: 'Wheat' },
  { code: 7, label: 'Cotton' },
  { code: 8, label: 'Utes' },
  { code: 9, label: 'Fallow' },
  { code: 10, label: 'Pumps' },
]

export const VEHICLE_TYPES = [
  'Ute',
  'Tractor',
  'Header',
  'Mower',
  'Pump',
  'Sprayer',
  'Truck',
  'Other',
]

export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['admin', 'manager', 'staff'] },
  { path: '/fuel/new', label: 'Log Fuel', icon: 'plus', roles: ['admin', 'manager', 'staff'] },
  { path: '/fuel', label: 'History', icon: 'list', roles: ['admin', 'manager', 'staff'] },
  { path: '/sites', label: 'Fuel Sites', icon: 'tank', roles: ['admin', 'manager'] },
  { path: '/vehicles', label: 'Vehicles', icon: 'truck', roles: ['admin', 'manager'] },
  { path: '/codes', label: 'Activity Codes', icon: 'tag', roles: ['admin', 'manager'] },
  { path: '/contractors', label: 'Contractors', icon: 'users', roles: ['admin', 'manager'] },
  { path: '/reports', label: 'Reports', icon: 'chart', roles: ['admin', 'manager'] },
  { path: '/reconciliation', label: 'Reconciliation', icon: 'scale', roles: ['admin', 'manager'] },
  { path: '/admin/users', label: 'Users', icon: 'people', roles: ['admin'] },
  { path: '/admin/farms', label: 'Farms', icon: 'farm', roles: ['admin'] },
  { path: '/settings', label: 'Settings', icon: 'gear', roles: ['admin', 'manager', 'staff'] },
]
