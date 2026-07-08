import { format, parseISO } from 'date-fns'

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr
    return format(date, 'dd/MM/yyyy')
  } catch {
    return dateStr
  }
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr
    return format(date, 'dd/MM/yyyy HH:mm')
  } catch {
    return dateStr
  }
}

export function formatLitres(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (isNaN(num)) return '—'
  return `${num.toLocaleString('en-AU', { maximumFractionDigits: 1 })} L`
}

export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (isNaN(num)) return '—'
  return num.toLocaleString('en-AU', { maximumFractionDigits: decimals })
}

export function formatMonth(dateStr) {
  if (!dateStr) return '—'
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr
    return format(date, 'MMMM yyyy')
  } catch {
    return dateStr
  }
}

export function todayISO() {
  return new Date().toISOString().split('T')[0]
}

export function getDirection(txn) {
  if (txn.fuel_in != null && Number(txn.fuel_in) > 0) return 'in'
  return 'out'
}
