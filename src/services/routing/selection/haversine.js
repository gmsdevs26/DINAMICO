import { parseLatitude, parseLongitude } from '../../../utils/address'

export const EARTH_RADIUS_KM = 6371.0088

export function normalizeCoordinates(value) {
  if (!value) return null

  const latitude = parseLatitude(value.latitude)
  const longitude = parseLongitude(value.longitude)

  if (latitude === null || longitude === null) return null

  return { latitude, longitude }
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180
}

export function haversineKm(origin, destination) {
  const start = normalizeCoordinates(origin)
  const end = normalizeCoordinates(destination)

  if (!start || !end) return null

  const latitudeDelta = toRadians(end.latitude - start.latitude)
  const longitudeDelta = toRadians(end.longitude - start.longitude)
  const startLatitude = toRadians(start.latitude)
  const endLatitude = toRadians(end.latitude)

  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(startLatitude) * Math.cos(endLatitude) * Math.sin(longitudeDelta / 2) ** 2

  const angularDistance = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))

  return EARTH_RADIUS_KM * angularDistance
}

export function formatDistanceKm(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || !Number.isFinite(distanceKm)) {
    return null
  }

  const safeDistance = Math.max(0, distanceKm)

  if (safeDistance < 1) {
    return `${Math.round(safeDistance * 1000)} m`
  }

  return `${safeDistance.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} km`
}
