import {
  formatAddressFull,
  hasAddressData,
  hasValidCoordinates,
  parseLatitude,
  parseLongitude
} from '../../utils/address'

export const GOOGLE_MAPS_BASE_URL = 'https://www.google.com/maps/dir/'

export function buildDestination(delivery) {
  if (hasValidCoordinates(delivery)) {
    const latitude = parseLatitude(delivery.latitude)
    const longitude = parseLongitude(delivery.longitude)
    return `${latitude},${longitude}`
  }

  if (hasAddressData(delivery)) {
    return formatAddressFull(delivery)
  }

  return ''
}

export function buildGoogleMapsUrl(delivery) {
  const destination = buildDestination(delivery)

  if (!destination || !destination.trim()) {
    throw new Error('A entrega não possui endereço ou coordenadas para navegação.')
  }

  return `${GOOGLE_MAPS_BASE_URL}?api=1&destination=${encodeURIComponent(
    destination
  )}&travelmode=driving&dir_action=navigate`
}

export function openGoogleMaps(delivery) {
  const url = buildGoogleMapsUrl(delivery)
  window.open(url, '_blank', 'noopener,noreferrer')
  return url
}
