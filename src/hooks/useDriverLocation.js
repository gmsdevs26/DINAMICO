import { useCallback, useEffect, useRef, useState } from 'react'
import { parseLatitude, parseLongitude } from '../utils/address'

const INITIAL_STATE = Object.freeze({
  status: 'idle',
  latitude: null,
  longitude: null,
  accuracy: null,
  updatedAt: null,
  error: null
})

function geolocationSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
}

export default function useDriverLocation({ autoRequest = true } = {}) {
  const [state, setState] = useState(INITIAL_STATE)
  const activeRef = useRef(false)

  useEffect(() => {
    activeRef.current = true
    return () => {
      activeRef.current = false
    }
  }, [])

  const requestLocation = useCallback(() => {
    if (!geolocationSupported()) {
      setState({
        ...INITIAL_STATE,
        status: 'unsupported',
        error: 'Localização não está disponível neste navegador.'
      })
      return Promise.resolve(null)
    }

    setState((current) => ({ ...current, status: 'requesting', error: null }))

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latitude = parseLatitude(position?.coords?.latitude)
          const longitude = parseLongitude(position?.coords?.longitude)

          if (latitude === null || longitude === null) {
            const invalidState = {
              ...INITIAL_STATE,
              status: 'unavailable',
              error: 'A localização retornada pelo dispositivo é inválida.'
            }
            if (activeRef.current) setState(invalidState)
            resolve(null)
            return
          }

          const nextState = {
            status: 'granted',
            latitude,
            longitude,
            accuracy: Number.isFinite(position?.coords?.accuracy)
              ? position.coords.accuracy
              : null,
            updatedAt: new Date().toISOString(),
            error: null
          }
          if (activeRef.current) setState(nextState)
          resolve(nextState)
        },
        (error) => {
          const denied = error?.code === 1
          const unavailable = error?.code === 2
          const nextState = {
            ...INITIAL_STATE,
            status: denied ? 'denied' : unavailable ? 'unavailable' : 'error',
            error: denied
              ? 'Permissão de localização negada. A seleção manual continua disponível.'
              : unavailable
                ? 'Localização indisponível agora. A proximidade não pôde ser calculada.'
                : 'Não foi possível obter a localização a tempo.'
          }
          if (activeRef.current) setState(nextState)
          resolve(null)
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      )
    })
  }, [])

  useEffect(() => {
    if (!autoRequest || !geolocationSupported()) return undefined

    const permissions = navigator.permissions
    if (!permissions?.query) return undefined

    let cancelled = false

    permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        if (cancelled) return

        if (result.state === 'granted') {
          requestLocation()
        } else if (result.state === 'denied') {
          setState({
            ...INITIAL_STATE,
            status: 'denied',
            error: 'Permissão de localização negada. A seleção manual continua disponível.'
          })
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [autoRequest, requestLocation])

  const hasLocation =
    state.status === 'granted' &&
    parseLatitude(state.latitude) !== null &&
    parseLongitude(state.longitude) !== null

  return {
    ...state,
    supported: geolocationSupported(),
    hasLocation,
    requestLocation
  }
}
