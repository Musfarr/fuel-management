import { ReferenceDataPage } from '../../components/ui/ReferenceDataPage'
import { fetchActivityCodes, createActivityCode, deleteActivityCode } from '../../lib/supabaseQueries'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { ROLES } from '../../lib/constants'

export default function ActivityCodesPage() {
  const { profile, role } = useAuth()
  const { activeFarmId } = useFarm()
  const farmId = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id

  if (!farmId) {
    return (
      <div className="alert alert-warning m-3">
        {role === ROLES.ADMIN ? 'Select a farm from the top bar to manage activity codes.' : 'No farm assigned to your account.'}
      </div>
    )
  }

  return (
    <ReferenceDataPage
      title="Activity Codes"
      fetchItems={fetchActivityCodes}
      createItem={createActivityCode}
      deleteItem={deleteActivityCode}
      farmId={farmId}
      fields={[
        { name: 'code', label: 'Code #', type: 'number', required: true, inputMode: 'numeric', placeholder: 'e.g. 5', colClass: 'col-md-3' },
        { name: 'label', label: 'Label', type: 'text', required: true, placeholder: 'e.g. Wheat, Cotton, Utes', colClass: 'col-md-9' },
      ]}
      emptyMessage="Add activity/crop codes to categorise fuel usage. Common codes: 1=R&M, 2=Levelling, 3=Mungbeans, 4=Chickpeas, 5=Wheat, 7=Cotton, 8=Utes, 9=Fallow, 10=Pumps."
    />
  )
}
