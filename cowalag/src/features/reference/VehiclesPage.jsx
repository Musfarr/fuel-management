import { ReferenceDataPage } from '../../components/ui/ReferenceDataPage'
import { fetchVehicles, createVehicle, deleteVehicle } from '../../lib/supabaseQueries'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { ROLES, VEHICLE_TYPES } from '../../lib/constants'

export default function VehiclesPage() {
  const { profile, role } = useAuth()
  const { activeFarmId } = useFarm()
  const farmId = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id

  if (!farmId) {
    return (
      <div className="alert alert-warning m-3">
        {role === ROLES.ADMIN ? 'Select a farm from the top bar to manage vehicles.' : 'No farm assigned to your account.'}
      </div>
    )
  }

  return (
    <ReferenceDataPage
      title="Vehicles"
      fetchItems={fetchVehicles}
      createItem={createVehicle}
      deleteItem={deleteVehicle}
      farmId={farmId}
      fields={[
        { name: 'name', label: 'Vehicle / Machine Name', type: 'text', required: true, placeholder: 'e.g. Tractor 1, Ute A' },
        {
          name: 'type',
          label: 'Type',
          type: 'select',
          required: false,
          placeholder: 'Select type…',
          options: VEHICLE_TYPES.map((t) => ({ value: t, label: t })),
        },
      ]}
      emptyMessage="Add vehicles and machinery so they appear in the fuel logging dropdown."
    />
  )
}
