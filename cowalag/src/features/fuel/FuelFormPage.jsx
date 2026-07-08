import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useFarm } from '../../context/FarmContext'
import { useToast } from '../../context/ToastContext'
import { getFuelSites, getVehicles, getActivityCodes, getContractors, saveFuelTransaction } from '../../lib/dataAccess'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { DIRECTION, ROLES } from '../../lib/constants'
import { todayISO } from '../../lib/format'
import { useConnectivity } from '../../context/ConnectivityContext'

export default function FuelFormPage() {
  const { user, profile, role } = useAuth()
  const { activeFarmId } = useFarm()
  const { refreshPendingCount, isOnline } = useConnectivity()
  const toast = useToast()
  const navigate = useNavigate()

  const [sites, setSites] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [codes, setCodes] = useState([])
  const [contractors, setContractors] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const farmId = role === ROLES.ADMIN ? activeFarmId : profile?.farm_id

  const [form, setForm] = useState({
    date: todayISO(),
    direction: DIRECTION.OUT,
    fuel_site_id: '',
    vehicle_id: '',
    contractor_id: '',
    meter_start: '',
    meter_finish: '',
    total: '',
    fuel_in: '',
    km_or_hours: '',
    purpose: '',
    activity_code_id: '',
  })

  useEffect(() => {
    async function load() {
      if (!farmId) { setLoading(false); return }
      try {
        const [s, v, c, ct] = await Promise.all([
          getFuelSites(farmId),
          getVehicles(farmId),
          getActivityCodes(farmId),
          getContractors(farmId),
        ])
        setSites(s)
        setVehicles(v)
        setCodes(c)
        setContractors(ct)
      } catch (err) {
        toast.error(`Failed to load form data: ${err.message}`)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [farmId, toast])

  const computedTotal = form.meter_start && form.meter_finish
    ? (Number(form.meter_finish) - Number(form.meter_start)).toFixed(1)
    : ''

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e, addAnother = false) => {
    e.preventDefault()
    if (!farmId) {
      toast.error('No farm selected')
      return
    }

    setSaving(true)
    try {
      if (!form.fuel_site_id) {
        toast.error('Please select a fuel site')
        setSaving(false)
        return
      }
      const payload = {
        farm_id: farmId,
        fuel_site_id: form.fuel_site_id,
        vehicle_id: form.vehicle_id || null,
        contractor_id: form.contractor_id || null,
        date: form.date,
        meter_start: form.meter_start ? Number(form.meter_start) : null,
        meter_finish: form.meter_finish ? Number(form.meter_finish) : null,
        total: form.direction === DIRECTION.OUT
          ? (form.total ? Number(form.total) : (computedTotal ? Number(computedTotal) : null))
          : null,
        fuel_in: form.direction === DIRECTION.IN
          ? (form.fuel_in ? Number(form.fuel_in) : null)
          : null,
        km_or_hours: form.km_or_hours ? Number(form.km_or_hours) : null,
        purpose: form.purpose || null,
        activity_code_id: form.activity_code_id || null,
        signed_by_user_id: user.id,
        sync_status: 'synced',
      }

      const { queued } = await saveFuelTransaction(payload)
      await refreshPendingCount()
      if (queued) {
        toast.success('Saved offline — will sync when back online')
      } else {
        toast.success('Fuel entry saved')
      }

      if (addAnother) {
        setForm({
          date: form.date,
          direction: form.direction,
          fuel_site_id: form.fuel_site_id,
          vehicle_id: '',
          contractor_id: '',
          meter_start: '',
          meter_finish: '',
          total: '',
          fuel_in: '',
          km_or_hours: '',
          purpose: '',
          activity_code_id: '',
        })
      } else {
        navigate('/fuel')
      }
    } catch (err) {
      toast.error(`Failed to save: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading && isOnline) return <Spinner className="py-5" />

  return (
    <div>
      <PageHeader title="Log Fuel Transaction" />

      {!farmId && (
        <div className="alert alert-warning">
          No farm selected. {role === ROLES.ADMIN ? 'Please select a farm from the top bar.' : 'Contact your administrator.'}
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <form onSubmit={(e) => handleSubmit(e, false)}>
            <div className="row g-3">
              {/* Direction toggle */}
              <div className="col-12">
                <label className="form-label">Direction</label>
                <div className="btn-group w-100" role="group">
                  <input type="radio" className="btn-check" name="direction" id="dir-out" autoComplete="off"
                    checked={form.direction === DIRECTION.OUT} onChange={() => handleChange('direction', DIRECTION.OUT)} />
                  <label className="btn btn-outline-primary btn-lg" htmlFor="dir-out">Fuel Out (Dispense)</label>

                  <input type="radio" className="btn-check" name="direction" id="dir-in" autoComplete="off"
                    checked={form.direction === DIRECTION.IN} onChange={() => handleChange('direction', DIRECTION.IN)} />
                  <label className="btn btn-outline-secondary btn-lg" htmlFor="dir-in">Fuel In (Delivery)</label>
                </div>
              </div>

              {/* Date */}
              <div className="col-md-6">
                <label htmlFor="date" className="form-label">Date</label>
                <input id="date" type="date" className="form-control form-control-lg"
                  value={form.date} onChange={(e) => handleChange('date', e.target.value)} required />
              </div>

              {/* Fuel Site */}
              <div className="col-md-6">
                <label htmlFor="site" className="form-label">Fuel Site / Tank</label>
                <select id="site" className="form-select form-select-lg"
                  value={form.fuel_site_id} onChange={(e) => handleChange('fuel_site_id', e.target.value)} required>
                  <option value="">Select site…</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              {/* Vehicle */}
              <div className="col-md-6">
                <label htmlFor="vehicle" className="form-label">Vehicle / Machine</label>
                <select id="vehicle" className="form-select form-select-lg"
                  value={form.vehicle_id} onChange={(e) => handleChange('vehicle_id', e.target.value)}
                  disabled={form.direction === DIRECTION.IN}>
                  <option value="">{form.direction === DIRECTION.IN ? 'N/A (delivery)' : 'Select vehicle…'}</option>
                  {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}{v.type ? ` (${v.type})` : ''}</option>)}
                </select>
              </div>

              {/* Contractor */}
              <div className="col-md-6">
                <label htmlFor="contractor" className="form-label">Contractor (optional)</label>
                <select id="contractor" className="form-select form-select-lg"
                  value={form.contractor_id} onChange={(e) => handleChange('contractor_id', e.target.value)}>
                  <option value="">None</option>
                  {contractors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              {/* Meter Start / Finish */}
              <div className="col-md-4">
                <label htmlFor="meter_start" className="form-label">Meter Start</label>
                <input id="meter_start" type="number" step="0.1" inputMode="decimal" className="form-control form-control-lg tabular-nums"
                  value={form.meter_start} onChange={(e) => handleChange('meter_start', e.target.value)}
                  placeholder="0.0" />
              </div>
              <div className="col-md-4">
                <label htmlFor="meter_finish" className="form-label">Meter Finish</label>
                <input id="meter_finish" type="number" step="0.1" inputMode="decimal" className="form-control form-control-lg tabular-nums"
                  value={form.meter_finish} onChange={(e) => handleChange('meter_finish', e.target.value)}
                  placeholder="0.0" />
              </div>
              <div className="col-md-4">
                <label htmlFor="total" className="form-label">Total (L)</label>
                <input id="total" type="number" step="0.1" inputMode="decimal" className="form-control form-control-lg tabular-nums"
                  value={form.total || computedTotal} onChange={(e) => handleChange('total', e.target.value)}
                  placeholder={computedTotal || 'Auto-calculated'} />
                {computedTotal && !form.total && (
                  <small className="text-muted">Auto: {computedTotal} L</small>
                )}
              </div>

              {/* Fuel In quantity (only when direction = in) */}
              {form.direction === DIRECTION.IN && (
                <div className="col-md-6">
                  <label htmlFor="fuel_in" className="form-label">Fuel In Quantity (L)</label>
                  <input id="fuel_in" type="number" step="0.1" inputMode="decimal" className="form-control form-control-lg tabular-nums"
                    value={form.fuel_in} onChange={(e) => handleChange('fuel_in', e.target.value)}
                    placeholder="0.0" />
                </div>
              )}

              {/* KM/HR */}
              <div className="col-md-6">
                <label htmlFor="km_or_hours" className="form-label">KM / Hours</label>
                <input id="km_or_hours" type="number" step="0.1" inputMode="decimal" className="form-control form-control-lg tabular-nums"
                  value={form.km_or_hours} onChange={(e) => handleChange('km_or_hours', e.target.value)}
                  placeholder="0.0" />
              </div>

              {/* Activity Code */}
              <div className="col-md-6">
                <label htmlFor="activity_code" className="form-label">Activity / Crop Code</label>
                <select id="activity_code" className="form-select form-select-lg"
                  value={form.activity_code_id} onChange={(e) => handleChange('activity_code_id', e.target.value)}>
                  <option value="">Select code…</option>
                  {codes.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.label}</option>)}
                </select>
              </div>

              {/* Purpose */}
              <div className="col-12">
                <label htmlFor="purpose" className="form-label">Purpose / Notes</label>
                <input id="purpose" type="text" className="form-control form-control-lg"
                  value={form.purpose} onChange={(e) => handleChange('purpose', e.target.value)}
                  placeholder="e.g. Spraying, Central house" />
              </div>

              {/* Signed by */}
              <div className="col-12">
                <div className="alert alert-light border d-flex align-items-center gap-2 mb-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="small">Signed in as <strong>{profile?.full_name || 'Current user'}</strong></span>
                </div>
              </div>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-primary btn-lg flex-grow-1" disabled={saving || !farmId}>
                {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                {saving ? 'Saving…' : 'Save Entry'}
              </button>
              <button type="button" className="btn btn-outline-primary btn-lg"
                onClick={(e) => handleSubmit(e, true)} disabled={saving || !farmId}>
                Save & Add Another
              </button>
              <button type="button" className="btn btn-outline-secondary btn-lg"
                onClick={() => navigate('/fuel')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
