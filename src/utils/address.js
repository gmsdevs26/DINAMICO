import { normalizeText } from './text'

export function parseCoordinate(value, min, max) {
  if (value === null || value === undefined || value === '') return null

  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null

  return parsed
}

export function parseLatitude(value) {
  return parseCoordinate(value, -90, 90)
}

export function parseLongitude(value) {
  return parseCoordinate(value, -180, 180)
}

export function hasValidCoordinates(delivery) {
  return parseLatitude(delivery?.latitude) !== null && parseLongitude(delivery?.longitude) !== null
}

function getAddressText(delivery) {
  return String(delivery?.addressText ?? '').trim()
}

function hasStructuredAddress(delivery) {
  if (!delivery) return false

  return ['street', 'number', 'complement', 'district', 'city', 'state', 'zip'].some(
    (field) => String(delivery[field] ?? '').trim().length > 0
  )
}

export function hasAddressData(delivery) {
  return Boolean(getAddressText(delivery)) || hasStructuredAddress(delivery)
}

export function normalizeAddress(delivery) {
  if (!delivery) return ''

  if (!hasStructuredAddress(delivery)) {
    return normalizeText(getAddressText(delivery))
  }

  return [
    delivery.street,
    delivery.number,
    delivery.complement,
    delivery.district,
    delivery.city,
    delivery.state
  ]
    .map(normalizeText)
    .join('|')
}

export function formatStreetLine(delivery) {
  if (!delivery) return ''

  const street = String(delivery.street ?? '').trim()
  const number = String(delivery.number ?? '').trim()
  const complement = String(delivery.complement ?? '').trim()

  if (!street) return ''

  const withNumber = number ? `${street}, ${number}` : street
  return complement ? `${withNumber} — ${complement}` : withNumber
}

export function formatAddressShort(delivery) {
  if (!delivery) return ''

  if (!hasStructuredAddress(delivery)) {
    return getAddressText(delivery)
  }

  const parts = [formatStreetLine(delivery)]

  if (delivery.district) parts.push(String(delivery.district).trim())

  const city = String(delivery.city ?? '').trim()
  const state = String(delivery.state ?? '').trim()
  if (city) parts.push(state ? `${city}/${state}` : city)

  return parts.filter(Boolean).join(' · ')
}

export function formatAddressFull(delivery) {
  if (!delivery) return ''

  if (!hasStructuredAddress(delivery)) {
    return getAddressText(delivery)
  }

  const parts = [formatStreetLine(delivery)]

  if (delivery.district) parts.push(String(delivery.district).trim())

  const city = String(delivery.city ?? '').trim()
  const state = String(delivery.state ?? '').trim()
  if (city) parts.push(state ? `${city} - ${state}` : city)

  const zip = String(delivery.zip ?? '').trim()
  if (zip) parts.push(`CEP ${zip}`)

  parts.push('Brasil')

  return parts.filter(Boolean).join(', ')
}
