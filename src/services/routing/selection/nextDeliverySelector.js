import { DELIVERY_STATUS, isRetryableStatus } from '../../../constants/deliveryStatus'
import { hasValidCoordinates, parseLatitude, parseLongitude } from '../../../utils/address'
import { timeToMinutes } from '../../../utils/dates'
import { formatWindow, isValidWindow } from '../../../utils/deliveryWindows'
import { normalizeText } from '../../../utils/text'
import { formatDistanceKm, normalizeCoordinates } from './haversine'
import {
  HAVERSINE_DISTANCE_PROVIDER,
  resolveDistanceProvider
} from './distanceProvider'

export const SELECTION_SOURCE = Object.freeze({
  AUTOMATIC: 'automatic',
  MANUAL: 'manual'
})

export const PROXIMITY_STATUS = Object.freeze({
  ESTIMATED: 'estimated',
  NO_DRIVER_LOCATION: 'no-driver-location',
  NO_COORDINATES: 'no-coordinates',
  UNAVAILABLE: 'unavailable',
  NO_DELIVERY: 'no-delivery'
})

const PRIORITY_WEIGHTS = Object.freeze({
  critica: 200,
  urgente: 100,
  urgent: 100,
  alta: 50,
  high: 50,
  normal: 0,
  media: 0,
  medium: 0,
  baixa: -50,
  low: -50
})

export function getPriorityWeight(priority) {
  if (typeof priority === 'number' && Number.isFinite(priority)) return priority

  const normalized = normalizeText(priority)
  if (!normalized) return 0

  if (normalized in PRIORITY_WEIGHTS) return PRIORITY_WEIGHTS[normalized]

  const numeric = Number(String(priority).replace(',', '.'))
  return Number.isFinite(numeric) ? numeric : 0
}

export function buildClientLookup(clients = []) {
  if (clients instanceof Map) return clients

  const lookup = new Map()

  for (const client of clients ?? []) {
    if (client?.id) lookup.set(client.id, client)
  }

  return lookup
}

export function resolveDeliveryCoordinates(delivery, client = null) {
  if (hasValidCoordinates(delivery)) {
    return {
      latitude: parseLatitude(delivery.latitude),
      longitude: parseLongitude(delivery.longitude),
      source: 'delivery'
    }
  }

  if (hasValidCoordinates(client)) {
    return {
      latitude: parseLatitude(client.latitude),
      longitude: parseLongitude(client.longitude),
      source: 'client'
    }
  }

  return null
}

function normalizeUnloadMinutes(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return parsed
}

function nowInMinutes(now) {
  const date = now instanceof Date ? now : new Date(now)
  if (Number.isNaN(date.getTime())) return 0
  return date.getHours() * 60 + date.getMinutes()
}

export function getDeliveryWindowState(delivery, now = new Date()) {
  const start = delivery?.windowStart ?? ''
  const end = delivery?.windowEnd ?? ''
  const startMinutes = timeToMinutes(start)
  const endMinutes = timeToMinutes(end)
  const currentMinutes = nowInMinutes(now)

  if (!isValidWindow(start, end)) {
    return {
      valid: false,
      state: 'unscheduled',
      available: true,
      label: 'Horário de recebimento não informado',
      start: start || null,
      end: end || null,
      startMinutes: null,
      endMinutes: null,
      deadlineMinutes: null,
      needsImmediateStart: false,
      currentMinutes
    }
  }

  const deadlineMinutes = endMinutes - normalizeUnloadMinutes(delivery?.unloadMinutes)

  if (currentMinutes < startMinutes) {
    return {
      valid: true,
      state: 'upcoming',
      available: false,
      label: `Recebimento a partir das ${start}`,
      start,
      end,
      startMinutes,
      endMinutes,
      deadlineMinutes,
      minutesUntilOpen: startMinutes - currentMinutes,
      needsImmediateStart: false,
      currentMinutes
    }
  }

  if (currentMinutes > endMinutes) {
    return {
      valid: true,
      state: 'late',
      available: true,
      label: `Janela encerrada às ${end}`,
      start,
      end,
      startMinutes,
      endMinutes,
      deadlineMinutes,
      minutesLate: currentMinutes - endMinutes,
      needsImmediateStart: true,
      currentMinutes
    }
  }

  return {
    valid: true,
    state: 'open',
    available: true,
    label: `Recebimento até ${end}`,
    start,
    end,
    startMinutes,
    endMinutes,
    deadlineMinutes,
    minutesUntilClose: endMinutes - currentMinutes,
    needsImmediateStart: currentMinutes >= deadlineMinutes,
    currentMinutes
  }
}

function sortWindowValue(windowInfo) {
  if (windowInfo.state === 'upcoming') return windowInfo.startMinutes
  if (windowInfo.deadlineMinutes !== null) return windowInfo.deadlineMinutes
  return Number.MAX_SAFE_INTEGER
}

function evaluateCandidate(delivery, context) {
  const client = delivery?.clientId ? context.clients.get(delivery.clientId) ?? null : null
  const coordinates = resolveDeliveryCoordinates(delivery, client)
  const windowInfo = getDeliveryWindowState(delivery, context.now)
  const priority = getPriorityWeight(delivery?.priority)
  const eligible = isRetryableStatus(delivery?.status)
  const statusRank = delivery?.status === DELIVERY_STATUS.PENDING ? 0 : 1
  const availabilityRank = windowInfo.available ? 0 : 1

  let distanceKm = null

  if (context.origin && coordinates) {
    const computed = context.provider.distanceKm(context.origin, coordinates)
    distanceKm = Number.isFinite(computed) ? computed : null
  }

  return {
    delivery,
    eligible,
    status: delivery?.status,
    statusRank,
    availabilityRank,
    priority,
    windowInfo,
    windowLabel: formatWindow(windowInfo.start, windowInfo.end),
    coordinates,
    distanceKm,
    distanceLabel: formatDistanceKm(distanceKm),
    proximityAvailable: distanceKm !== null,
    sequence: delivery?.sequence ?? Number.MAX_SAFE_INTEGER
  }
}

export function compareCandidates(first, second) {
  if (first.statusRank !== second.statusRank) return first.statusRank - second.statusRank
  if (first.availabilityRank !== second.availabilityRank) {
    return first.availabilityRank - second.availabilityRank
  }
  if (first.priority !== second.priority) return second.priority - first.priority

  const firstWindow = sortWindowValue(first.windowInfo)
  const secondWindow = sortWindowValue(second.windowInfo)
  if (firstWindow !== secondWindow) return firstWindow - secondWindow

  if (first.distanceKm !== second.distanceKm) {
    if (first.distanceKm === null) return 1
    if (second.distanceKm === null) return -1
    if (Math.abs(first.distanceKm - second.distanceKm) > 1e-9) {
      return first.distanceKm - second.distanceKm
    }
  }

  if (first.sequence !== second.sequence) return first.sequence - second.sequence

  return String(first.delivery?.id ?? '').localeCompare(String(second.delivery?.id ?? ''))
}

function proximityStatusFor(selected, origin) {
  if (!selected) return PROXIMITY_STATUS.NO_DELIVERY
  if (!origin) return PROXIMITY_STATUS.NO_DRIVER_LOCATION
  if (!selected.coordinates) return PROXIMITY_STATUS.NO_COORDINATES
  if (selected.distanceKm === null) return PROXIMITY_STATUS.UNAVAILABLE
  return PROXIMITY_STATUS.ESTIMATED
}

export function selectNextDelivery(deliveries = [], options = {}) {
  const provider = resolveDistanceProvider(options.distanceProvider)
  const clients = buildClientLookup(options.clients)
  const origin = normalizeCoordinates(options.driverLocation)
  const context = {
    provider,
    clients,
    origin,
    now: options.now ?? new Date()
  }

  const ranked = (deliveries ?? [])
    .filter(Boolean)
    .map((delivery) => evaluateCandidate(delivery, context))
    .filter((candidate) => candidate.eligible)
    .sort(compareCandidates)

  const manualCandidate = options.manualDeliveryId
    ? ranked.find((candidate) => candidate.delivery.id === options.manualDeliveryId) ?? null
    : null

  const selected = manualCandidate ?? ranked[0] ?? null
  const source = manualCandidate ? SELECTION_SOURCE.MANUAL : SELECTION_SOURCE.AUTOMATIC
  const upcoming = ranked
    .filter((candidate) => candidate.windowInfo.state === 'upcoming')
    .sort((first, second) => {
      if (first.windowInfo.startMinutes !== second.windowInfo.startMinutes) {
        return first.windowInfo.startMinutes - second.windowInfo.startMinutes
      }
      return compareCandidates(first, second)
    })

  return {
    delivery: selected?.delivery ?? null,
    candidate: selected,
    source,
    manualFound: Boolean(manualCandidate),
    ranked,
    upcoming,
    hasAvailableNow: ranked.some((candidate) => candidate.windowInfo.available),
    availableNow: selected?.windowInfo.available ?? false,
    proximityAvailable: selected?.proximityAvailable ?? false,
    proximityStatus: proximityStatusFor(selected, origin),
    locationAvailable: Boolean(origin),
    distanceProvider: {
      id: provider.id ?? HAVERSINE_DISTANCE_PROVIDER.id,
      label: provider.label ?? HAVERSINE_DISTANCE_PROVIDER.label,
      isEstimate: provider.isEstimate ?? true
    }
  }
}
