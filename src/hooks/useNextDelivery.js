import { useCallback, useEffect, useMemo, useState } from 'react'
import { buildStops } from '../services/routing/routeEngine'
import { selectNextDelivery } from '../services/routing/selection'
import useCurrentTime from './useCurrentTime'
import useDriverLocation from './useDriverLocation'

export default function useNextDelivery(
  deliveries = [],
  { clients = [], autoRequestLocation = true } = {}
) {
  const now = useCurrentTime(60000)
  const location = useDriverLocation({ autoRequest: autoRequestLocation })
  const [manualDeliveryId, setManualDeliveryId] = useState(null)

  const driverLocation = useMemo(
    () =>
      location.hasLocation
        ? { latitude: location.latitude, longitude: location.longitude }
        : null,
    [location.hasLocation, location.latitude, location.longitude]
  )

  const selection = useMemo(
    () =>
      selectNextDelivery(deliveries, {
        now,
        driverLocation,
        clients,
        manualDeliveryId
      }),
    [deliveries, now, driverLocation, clients, manualDeliveryId]
  )

  useEffect(() => {
    if (manualDeliveryId && !selection.manualFound) {
      setManualDeliveryId(null)
    }
  }, [manualDeliveryId, selection.manualFound])

  const stops = useMemo(() => buildStops(deliveries), [deliveries])
  const stop = useMemo(
    () =>
      selection.delivery
        ? stops.find((item) =>
            item.deliveries.some((delivery) => delivery.id === selection.delivery.id)
          ) ?? null
        : null,
    [selection.delivery, stops]
  )

  const clearManual = useCallback(() => setManualDeliveryId(null), [])

  return {
    now,
    location,
    selection,
    stops,
    stop,
    manualDeliveryId,
    selectDelivery: setManualDeliveryId,
    clearManual
  }
}
