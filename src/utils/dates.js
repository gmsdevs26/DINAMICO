const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

function pad(value) {
  return String(value).padStart(2, '0')
}

export function nowISO() {
  return new Date().toISOString()
}

export function todayISO(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function isValidDateOnly(value) {
  if (!DATE_ONLY_PATTERN.test(value ?? '')) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function parseDateOnly(value) {
  if (!isValidDateOnly(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDateBR(value) {
  if (!value) return '—'

  if (DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split('-')
    return `${day}/${month}/${year}`
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-BR').format(date)
}

export function formatLongDateBR(value = new Date()) {
  const date =
    typeof value === 'string' && DATE_ONLY_PATTERN.test(value)
      ? parseDateOnly(value)
      : value instanceof Date
        ? value
        : new Date(value)

  if (!date || Number.isNaN(date.getTime())) return '—'

  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(date)

  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export function formatDateTimeBR(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export function formatTimeBR(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function timeToMinutes(value) {
  const match = TIME_PATTERN.exec(value ?? '')
  if (!match) return null

  return Number(match[1]) * 60 + Number(match[2])
}

export function isValidTime(value) {
  return timeToMinutes(value) !== null
}

export function minutesToTime(minutes) {
  const normalized = ((minutes % 1440) + 1440) % 1440
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`
}

export function formatDateForInput(date = new Date()) {
  return todayISO(date)
}
