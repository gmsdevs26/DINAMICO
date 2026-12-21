import { haversineKm } from './haversine'

export const HAVERSINE_DISTANCE_PROVIDER = Object.freeze({
  id: 'haversine',
  label: 'Distância em linha reta (estimativa)',
  isEstimate: true,
  distanceKm(origin, destination) {
    return haversineKm(origin, destination)
  }
})

export function resolveDistanceProvider(provider) {
  if (!provider) return HAVERSINE_DISTANCE_PROVIDER

  if (typeof provider.distanceKm !== 'function') {
    throw new Error('Provedor de distância inválido.')
  }

  return provider
}
