import { ReferenceDataPage } from '../../components/ui/ReferenceDataPage'
import { fetchFuelSites, createFuelSite, deleteFuelSite } from '../../lib/supabaseQueries'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { ROLES } from '../../lib/constants'

export default function FuelSitesPage() {
  const { profile, role } = useAuth()
  const { activeFarmId } = useFarm()
  const farmId = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id

  if (!farmId) {
    return (
      <div className="alert alert-warning m-3">
        {role === ROLES.ADMIN ? 'Select a farm from the top bar to manage fuel sites.' : 'No farm assigned to your account.'}
      </div>
    )
  }

  return (
    <ReferenceDataPage
      title="Fuel Sites"
      fetchItems={fetchFuelSites}
      createItem={createFuelSite}
      deleteItem={deleteFuelSite}
      farmId={farmId}
      fields={[
        { name: 'name', label: 'Site / Tank Name', type: 'text', required: true, placeholder: 'e.g. Main Tank, Bore Pump' },
      ]}
      emptyMessage="Add fuel sites (tanks, pumps) so they appear in the fuel logging dropdown."
    />
  )
}
