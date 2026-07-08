import { ReferenceDataPage } from '../../components/ui/ReferenceDataPage'
import { fetchFarms, createFarm, deleteFarm } from '../../lib/supabaseQueries'
import { useFarm } from '../../context/FarmContext'

export default function FarmsPage() {
  const { refreshFarms } = useFarm()
  return (
    <ReferenceDataPage
      title="Farms"
      fetchItems={() => fetchFarms()}
      createItem={createFarm}
      deleteItem={deleteFarm}
      onAfterChange={refreshFarms}
      fields={[
        { name: 'name', label: 'Farm Name', type: 'text', required: true, placeholder: 'e.g. Cowal North' },
      ]}
      emptyMessage="Add your first farm. Farms are the top-level entity — everything else belongs to a farm."
    />
  )
}
