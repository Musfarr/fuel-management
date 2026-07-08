import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from './PageHeader'
import { Spinner } from './Spinner'
import { EmptyState, ErrorState } from './EmptyState'
import { useToast } from '../../context/ToastContext'

export function ReferenceDataPage({
  title,
  icon,
  fields,
  fetchItems,
  createItem,
  deleteItem,
  farmId,
  emptyMessage,
  onAfterChange,
}) {
  const [items, setItems] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const toast = useToast()

  const blankForm = {}
  fields.forEach((f) => { blankForm[f.name] = f.defaultValue ?? '' })
  const [form, setForm] = useState(blankForm)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchItems(farmId)
      setItems(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [fetchItems, farmId])

  useEffect(() => { load() }, [load])

  const handleChange = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form }
      if (farmId) payload.farm_id = farmId
      fields.forEach((f) => {
        if (f.type === 'number' && payload[f.name] !== '') {
          payload[f.name] = Number(payload[f.name])
        }
        if (payload[f.name] === '') payload[f.name] = null
      })
      await createItem(payload)
      toast.success(`${title.slice(0, -1)} added`)
      setForm(blankForm)
      setShowForm(false)
      await load()
      if (onAfterChange) onAfterChange()
    } catch (err) {
      toast.error(`Failed to add: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteItem(id)
      toast.success('Deleted')
      setDeleteId(null)
      await load()
      if (onAfterChange) onAfterChange()
    } catch (err) {
      toast.error(`Failed to delete: ${err.message}`)
    }
  }

  if (loading) return <Spinner className="py-5" />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div>
      <PageHeader
        title={title}
        actions={
          !showForm && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-1">
                <path strokeLinecap="round" d="M12 5v14M5 12h14" />
              </svg>
              Add New
            </button>
          )
        }
      />

      {showForm && (
        <div className="card mb-3">
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row g-3 align-items-end">
                {fields.map((f) => (
                  <div key={f.name} className={f.colClass || 'col-md-6'}>
                    <label htmlFor={f.name} className="form-label">{f.label}</label>
                    {f.type === 'select' ? (
                      <select
                        id={f.name}
                        className="form-select form-select-lg"
                        value={form[f.name]}
                        onChange={(e) => handleChange(f.name, e.target.value)}
                        required={f.required}
                      >
                        <option value="">{f.placeholder || 'Select…'}</option>
                        {f.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={f.name}
                        type={f.type || 'text'}
                        step={f.step || undefined}
                        inputMode={f.inputMode}
                        className="form-control form-control-lg"
                        value={form[f.name]}
                        onChange={(e) => handleChange(f.name, e.target.value)}
                        required={f.required}
                        placeholder={f.placeholder}
                      />
                    )}
                  </div>
                ))}
                <div className="col-12">
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
                      {saving && <span className="spinner-border spinner-border-sm me-2" />}
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button type="button" className="btn btn-outline-secondary btn-lg" onClick={() => { setShowForm(false); setForm(blankForm) }}>
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {(!items || items.length === 0) ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              title={`No ${title.toLowerCase()} yet`}
              message={emptyMessage || `Add your first entry to start logging fuel transactions.`}
              action={!showForm && <button className="btn btn-primary" onClick={() => setShowForm(true)}>Add New</button>}
            />
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    {fields.map((f) => (
                      <th key={f.name}>{f.label}</th>
                    ))}
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      {fields.map((f) => (
                        <td key={f.name} className={f.type === 'number' ? 'tabular-nums' : ''}>
                          {f.render ? f.render(item) : (item[f.name] ?? '—')}
                        </td>
                      ))}
                      <td className="text-end">
                        {deleteId === item.id ? (
                          <>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item.id)}>Confirm</button>
                            <button className="btn btn-outline-secondary btn-sm ms-1" onClick={() => setDeleteId(null)}>Cancel</button>
                          </>
                        ) : (
                          <button className="btn btn-outline-danger btn-sm" onClick={() => setDeleteId(item.id)}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                            </svg>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
