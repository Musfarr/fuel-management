import { ReferenceDataPage } from '../../components/ui/ReferenceDataPage'
import { fetchContractors, createContractor, deleteContractor } from '../../lib/supabaseQueries'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { ROLES } from '../../lib/constants'

export default function ContractorsPage() {
  const { profile, role } = useAuth()
  const { activeFarmId } = useFarm()
  const farmId = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id

  if (!farmId) {
    return (
      <div className="alert alert-warning m-3">
        {role === ROLES.ADMIN ? 'Select a farm from the top bar to manage contractors.' : 'No farm assigned to your account.'}
      </div>
    )
  }

  return (
    <ReferenceDataPage
      title="Contractors"
      fetchItems={fetchContractors}
      createItem={createContractor}
      deleteItem={deleteContractor}
      farmId={farmId}
      fields={[
        { name: 'name', label: 'Contractor Name', type: 'text', required: true, placeholder: 'e.g. John Smith Ag' },
      ]}
      emptyMessage="Add contractors who do work on the farm. They'll appear as an optional selection when logging fuel."
    />
  )
}
