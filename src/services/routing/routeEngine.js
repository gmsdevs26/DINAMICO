import { DELIVERY_STATUS, isRetryableStatus, isReturnStatus } from '../../constants/deliveryStatus'
import { normalizeAddress } from '../../utils/address'
import { formatWindow, sortByReceivingWindow, windowsOverlap } from '../../utils/deliveryWindows'

function uniqueValues(values) {
  return [...new Set(values.filter(Boolean))]
}

export function buildStops(deliveries = []) {
  const ordered = [...deliveries].sort(
    (first, second) => (first.sequence ?? 0) - (second.sequence ?? 0)
  )
  const stops = []

  for (const delivery of ordered) {
    const addressKey = normalizeAddress(delivery)
    const existing = stops.find(
      (stop) =>
        stop.addressKey === addressKey &&
        windowsOverlap(stop.windowStart, stop.windowEnd, delivery.windowStart, delivery.windowEnd)
    )

    if (existing) {
      existing.deliveries.push(delivery)

      if (
        delivery.windowStart &&
        (!existing.windowStart || delivery.windowStart < existing.windowStart)
      ) {
        existing.windowStart = delivery.windowStart
      }

      if (delivery.windowEnd && (!existing.windowEnd || delivery.windowEnd > existing.windowEnd)) {
        existing.windowEnd = delivery.windowEnd
      }
    } else {
      stops.push({
        id: `stop-${delivery.id}`,
        addressKey,
        windowStart: delivery.windowStart ?? '',
        windowEnd: delivery.windowEnd ?? '',
        deliveries: [delivery]
      })
    }
  }

  return stops.map((stop, index) => {
    const clientNames = uniqueValues(stop.deliveries.map((delivery) => delivery.clientName))
    const firstDelivery = stop.deliveries[0]
    const pendingDeliveries = stop.deliveries.filter(
      (delivery) => delivery.status === DELIVERY_STATUS.PENDING
    )
    const deliveredCount = stop.deliveries.filter(
      (delivery) => delivery.status === DELIVERY_STATUS.DELIVERED
    ).length

    return {
      ...stop,
      sequence: index + 1,
      clientName:
        clientNames.length > 1 ? `${clientNames[0]} +${clientNames.length - 1}` : clientNames[0],
      clientNames,
      address: firstDelivery,
      totalNotes: stop.deliveries.length,
      deliveredCount,
      pendingDeliveries,
      allDelivered: deliveredCount === stop.deliveries.length,
      windowLabel: formatWindow(stop.windowStart, stop.windowEnd)
    }
  })
}

export function findGroupingSuggestions(deliveries = []) {
  const groups = new Map()

  for (const delivery of deliveries) {
    const key = normalizeAddress(delivery)
    if (!key) continue

    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(delivery)
  }

  const suggestions = []

  for (const group of groups.values()) {
    if (group.length < 2) continue

    let compatible = false

    for (let first = 0; first < group.length && !compatible; first += 1) {
      for (let second = first + 1; second < group.length; second += 1) {
        if (
          windowsOverlap(
            group[first].windowStart,
            group[first].windowEnd,
            group[second].windowStart,
            group[second].windowEnd
          )
        ) {
          compatible = true
          break
        }
      }
    }

    if (compatible) {
      suggestions.push({
        addressKey: normalizeAddress(group[0]),
        address: group[0],
        deliveries: group,
        totalNotes: group.length
      })
    }
  }

  return suggestions
}

export function sortDeliveriesForRoute(deliveries = []) {
  return sortByReceivingWindow(deliveries).map((delivery, index) => ({
    ...delivery,
    sequence: index + 1
  }))
}

export function flattenStops(stops = []) {
  return stops.flatMap((stop) => stop.deliveries)
}

export function findNextStop(stops = []) {
  const pendingStop = stops.find((stop) =>
    stop.deliveries.some((delivery) => delivery.status === DELIVERY_STATUS.PENDING)
  )

  if (pendingStop) return pendingStop

  return (
    stops.find((stop) =>
      stop.deliveries.some((delivery) => delivery.status === DELIVERY_STATUS.CLOSED)
    ) ?? null
  )
}

export function findNextDelivery(stops = []) {
  const deliveries = flattenStops(stops)

  return (
    deliveries.find((delivery) => delivery.status === DELIVERY_STATUS.PENDING) ??
    deliveries.find((delivery) => isRetryableStatus(delivery.status)) ??
    null
  )
}

export function computeLoadStats(deliveries = []) {
  const total = deliveries.length
  const delivered = deliveries.filter(
    (delivery) => delivery.status === DELIVERY_STATUS.DELIVERED
  ).length
  const waiting = deliveries.filter(
    (delivery) => delivery.status === DELIVERY_STATUS.PENDING
  ).length
  const closed = deliveries.filter(
    (delivery) => delivery.status === DELIVERY_STATUS.CLOSED
  ).length
  const skipped = deliveries.filter(
    (delivery) => delivery.status === DELIVERY_STATUS.SKIPPED
  ).length
  const returns = deliveries.filter((delivery) => isReturnStatus(delivery.status)).length
  const occurrences = deliveries.filter(
    (delivery) =>
      String(delivery.occurrence ?? '').trim().length > 0 ||
      delivery.status === DELIVERY_STATUS.CLOSED ||
      delivery.status === DELIVERY_STATUS.SKIPPED
  ).length
  const stops = buildStops(deliveries)
  const pending = total - delivered - returns
  const progress = total === 0 ? 0 : Math.round((delivered / total) * 100)

  return {
    total,
    stops: stops.length,
    delivered,
    waiting,
    pending,
    closed,
    skipped,
    returns,
    occurrences,
    progress
  }
}
