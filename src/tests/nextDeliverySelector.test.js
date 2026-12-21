import { describe, expect, it, vi } from 'vitest'
import {
  HAVERSINE_DISTANCE_PROVIDER,
  PROXIMITY_STATUS,
  SELECTION_SOURCE,
  formatDistanceKm,
  getDeliveryWindowState,
  getPriorityWeight,
  haversineKm,
  selectNextDelivery
} from '../services/routing/selection'
import { resolveDistanceProvider } from '../services/routing/selection/distanceProvider'
import { DELIVERY_STATUS } from '../constants/deliveryStatus'

const MORNING_NOW = new Date(2026, 11, 20, 9, 0)

function makeDelivery(overrides = {}) {
  return {
    id: 'delivery-1',
    invoiceNumber: '1001',
    clientName: 'Cliente Teste',
    street: 'Rua das Palmeiras',
    number: '100',
    district: 'Centro',
    city: 'Campo Bom',
    state: 'RS',
    latitude: -29.6,
    longitude: -51.0,
    windowStart: '08:00',
    windowEnd: '12:00',
    unloadMinutes: 15,
    priority: 'normal',
    status: DELIVERY_STATUS.PENDING,
    sequence: 1,
    ...overrides
  }
}

describe('seleção - Haversine e provedor de distância', () => {
  it('calcula distância em linha reta e formata em metros ou quilômetros', () => {
    expect(haversineKm({ latitude: -29.6, longitude: -51 }, { latitude: -29.6, longitude: -51 })).toBe(0)
    expect(
      haversineKm({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 })
    ).toBeCloseTo(111.195, 2)
    expect(haversineKm(null, { latitude: 0, longitude: 0 })).toBeNull()
    expect(haversineKm({ latitude: 200, longitude: 0 }, { latitude: 0, longitude: 0 })).toBeNull()
    expect(formatDistanceKm(0.25)).toBe('250 m')
    expect(formatDistanceKm(2.5)).toBe('2,5 km')
    expect(formatDistanceKm(null)).toBeNull()
  })

  it('expõe o provedor Haversine como estimativa e valida provedores customizados', () => {
    expect(HAVERSINE_DISTANCE_PROVIDER).toMatchObject({
      id: 'haversine',
      isEstimate: true
    })
    expect(
      resolveDistanceProvider({
        id: 'future-osrm',
        label: 'OSRM',
        isEstimate: false,
        distanceKm: () => 10
      })
    ).toMatchObject({ id: 'future-osrm' })
    expect(() => resolveDistanceProvider({ id: 'sem-funcao' })).toThrow(/provedor de distância inválido/i)
  })
})

describe('seleção - próxima entrega', () => {
  it('prioriza pendentes e escolhe a menor distância estimada entre entregas disponíveis', () => {
    const near = makeDelivery({
      id: 'near',
      sequence: 2,
      latitude: -29.61,
      longitude: -51.01
    })
    const far = makeDelivery({
      id: 'far',
      sequence: 1,
      latitude: -29.9,
      longitude: -51.3
    })
    const result = selectNextDelivery([far, near], {
      now: MORNING_NOW,
      driverLocation: { latitude: -29.6, longitude: -51 },
      clients: []
    })

    expect(result.delivery.id).toBe('near')
    expect(result.source).toBe(SELECTION_SOURCE.AUTOMATIC)
    expect(result.hasAvailableNow).toBe(true)
    expect(result.proximityStatus).toBe(PROXIMITY_STATUS.ESTIMATED)
    expect(result.distanceProvider).toMatchObject({ id: 'haversine', isEstimate: true })
    expect(result.candidate.distanceKm).toBeGreaterThan(0)
    expect(result.ranked.map((candidate) => candidate.delivery.id)).toEqual(['near', 'far'])
  })

  it('usa coordenadas do cliente como fallback quando a entrega não possui coordenadas', () => {
    const result = selectNextDelivery(
      [
        makeDelivery({
          id: 'sem-coordenadas',
          latitude: '',
          longitude: '',
          clientId: 'client-1'
        })
      ],
      {
        now: MORNING_NOW,
        driverLocation: { latitude: -29.6, longitude: -51 },
        clients: [
          {
            id: 'client-1',
            latitude: -29.601,
            longitude: -51.001
          }
        ]
      }
    )

    expect(result.proximityStatus).toBe(PROXIMITY_STATUS.ESTIMATED)
    expect(result.candidate.coordinates).toMatchObject({ latitude: -29.601, longitude: -51.001 })
    expect(result.candidate.distanceLabel).toBeTruthy()
  })

  it('não escolhe entregas finalizadas, devolvidas ou puladas e mantém fechadas para retry', () => {
    const result = selectNextDelivery(
      [
        makeDelivery({ id: 'done', status: DELIVERY_STATUS.DELIVERED }),
        makeDelivery({ id: 'partial', status: DELIVERY_STATUS.PARTIAL_RETURN }),
        makeDelivery({ id: 'full', status: DELIVERY_STATUS.FULL_RETURN }),
        makeDelivery({ id: 'skipped', status: DELIVERY_STATUS.SKIPPED }),
        makeDelivery({ id: 'closed-near', status: DELIVERY_STATUS.CLOSED, latitude: -29.6001 })
      ],
      {
        now: MORNING_NOW,
        driverLocation: { latitude: -29.6, longitude: -51 }
      }
    )

    expect(result.ranked.map((candidate) => candidate.delivery.id)).toEqual(['closed-near'])
    expect(result.delivery.id).toBe('closed-near')
    expect(result.source).toBe(SELECTION_SOURCE.AUTOMATIC)
  })

  it('prefere pendência distante a cliente fechado próximo e só escolhe fechado após resolver pendências', () => {
    const pending = makeDelivery({
      id: 'pending',
      status: DELIVERY_STATUS.PENDING,
      latitude: -29.9,
      longitude: -51.3,
      sequence: 2
    })
    const closed = makeDelivery({
      id: 'closed',
      status: DELIVERY_STATUS.CLOSED,
      latitude: -29.6001,
      longitude: -51,
      sequence: 1
    })

    const first = selectNextDelivery([closed, pending], {
      now: MORNING_NOW,
      driverLocation: { latitude: -29.6, longitude: -51 }
    })
    expect(first.delivery.id).toBe('pending')

    const retry = selectNextDelivery(
      [{ ...pending, status: DELIVERY_STATUS.DELIVERED }, closed],
      {
        now: MORNING_NOW,
        driverLocation: { latitude: -29.6, longitude: -51 }
      }
    )
    expect(retry.delivery.id).toBe('closed')
  })

  it('considera prioridade antes da distância e aceita rótulos ou números', () => {
    expect(getPriorityWeight('Crítica')).toBe(200)
    expect(getPriorityWeight('URGENTE')).toBe(100)
    expect(getPriorityWeight('alta')).toBe(50)
    expect(getPriorityWeight('baixa')).toBe(-50)
    expect(getPriorityWeight(75)).toBe(75)

    const urgentFar = makeDelivery({
      id: 'urgent',
      priority: 'urgente',
      latitude: -29.9,
      longitude: -51.3
    })
    const normalNear = makeDelivery({
      id: 'normal',
      priority: 'normal',
      latitude: -29.6001,
      longitude: -51
    })

    const result = selectNextDelivery([normalNear, urgentFar], {
      now: MORNING_NOW,
      driverLocation: { latitude: -29.6, longitude: -51 }
    })

    expect(result.delivery.id).toBe('urgent')
  })

  it('prioriza janela disponível e ordena próximos horários quando nada está aberto agora', () => {
    const now = new Date(2026, 11, 20, 7, 0)
    const futureLater = makeDelivery({
      id: 'future-later',
      windowStart: '10:00',
      windowEnd: '12:00',
      sequence: 1
    })
    const futureSoon = makeDelivery({
      id: 'future-soon',
      windowStart: '08:00',
      windowEnd: '12:00',
      sequence: 2
    })
    const open = makeDelivery({
      id: 'open-late',
      windowStart: '06:00',
      windowEnd: '09:00',
      sequence: 3,
      latitude: -29.9,
      longitude: -51.3
    })

    const someAvailable = selectNextDelivery([futureLater, futureSoon, open], {
      now,
      driverLocation: { latitude: -29.6, longitude: -51 }
    })
    expect(someAvailable.delivery.id).toBe('open-late')
    expect(someAvailable.hasAvailableNow).toBe(true)
    expect(someAvailable.upcoming.map((candidate) => candidate.delivery.id)).toEqual([
      'future-soon',
      'future-later'
    ])

    const onlyFuture = selectNextDelivery([futureLater, futureSoon], { now })
    expect(onlyFuture.hasAvailableNow).toBe(false)
    expect(onlyFuture.availableNow).toBe(false)
    expect(onlyFuture.delivery.id).toBe('future-soon')
    expect(onlyFuture.candidate.windowInfo.state).toBe('upcoming')
    expect(onlyFuture.upcoming).toHaveLength(2)
  })

  it('calcula prazo descontando o tempo de descarga e sinaliza início imediato', () => {
    const delivery = makeDelivery({
      windowStart: '08:00',
      windowEnd: '10:00',
      unloadMinutes: 30
    })
    const early = getDeliveryWindowState(delivery, new Date(2026, 11, 20, 9, 0))
    const deadline = getDeliveryWindowState(delivery, new Date(2026, 11, 20, 9, 30))
    const late = getDeliveryWindowState(delivery, new Date(2026, 11, 20, 10, 1))

    expect(early).toMatchObject({ state: 'open', deadlineMinutes: 570, needsImmediateStart: false })
    expect(deadline).toMatchObject({ state: 'open', needsImmediateStart: true })
    expect(late).toMatchObject({ state: 'late', available: true, needsImmediateStart: true })
  })

  it('informa ausência de localização ou coordenadas sem inventar distâncias', () => {
    const noDriver = selectNextDelivery([makeDelivery({ sequence: 1 }), makeDelivery({ id: 'b', sequence: 2 })], {
      now: MORNING_NOW
    })
    expect(noDriver.delivery.id).toBe('delivery-1')
    expect(noDriver.proximityStatus).toBe(PROXIMITY_STATUS.NO_DRIVER_LOCATION)
    expect(noDriver.ranked.every((candidate) => candidate.distanceKm === null)).toBe(true)
    expect(noDriver.locationAvailable).toBe(false)

    const noCoordinates = selectNextDelivery(
      [makeDelivery({ latitude: '', longitude: '', sequence: 2 }), makeDelivery({ id: 'valid', latitude: -29.7, longitude: -51.1, sequence: 1 })],
      { now: MORNING_NOW, driverLocation: { latitude: -29.6, longitude: -51 } }
    )
    expect(noCoordinates.proximityStatus).toBe(PROXIMITY_STATUS.ESTIMATED)
    expect(noCoordinates.delivery.id).toBe('valid')

    const onlyWithoutCoordinates = selectNextDelivery(
      [makeDelivery({ latitude: '', longitude: '', clientName: 'Sem coordenadas' })],
      { now: MORNING_NOW, driverLocation: { latitude: -29.6, longitude: -51 } }
    )
    expect(onlyWithoutCoordinates.delivery.clientName).toBe('Sem coordenadas')
    expect(onlyWithoutCoordinates.proximityStatus).toBe(PROXIMITY_STATUS.NO_COORDINATES)
    expect(onlyWithoutCoordinates.proximityAvailable).toBe(false)
    expect(onlyWithoutCoordinates.candidate.distanceLabel).toBeNull()
  })

  it('permite seleção manual, inclusive de cliente fechado, e ignora seleção inválida', () => {
    const pending = makeDelivery({ id: 'pending', sequence: 2 })
    const closed = makeDelivery({
      id: 'closed',
      status: DELIVERY_STATUS.CLOSED,
      sequence: 1,
      latitude: -29.9,
      longitude: -51.3
    })

    const manual = selectNextDelivery([pending, closed], {
      now: MORNING_NOW,
      driverLocation: { latitude: -29.6, longitude: -51 },
      manualDeliveryId: 'closed'
    })
    expect(manual.delivery.id).toBe('closed')
    expect(manual.source).toBe(SELECTION_SOURCE.MANUAL)
    expect(manual.manualFound).toBe(true)

    const invalid = selectNextDelivery([pending, closed], {
      now: MORNING_NOW,
      manualDeliveryId: 'nao-existe'
    })
    expect(invalid.delivery.id).toBe('pending')
    expect(invalid.source).toBe(SELECTION_SOURCE.AUTOMATIC)
    expect(invalid.manualFound).toBe(false)

    const deliveredManual = selectNextDelivery([pending], {
      now: MORNING_NOW,
      manualDeliveryId: 'done'
    })
    expect(deliveredManual.delivery.id).toBe('pending')
  })

  it('trata notas do mesmo endereço individualmente e retorna vazio quando não há elegíveis', () => {
    const first = makeDelivery({ id: 'same-1', sequence: 1 })
    const second = makeDelivery({ id: 'same-2', sequence: 2 })

    const result = selectNextDelivery([first, second], { now: MORNING_NOW })
    expect(result.ranked).toHaveLength(2)
    expect(result.delivery.id).toBe('same-1')

    const afterFirst = selectNextDelivery(
      [{ ...first, status: DELIVERY_STATUS.DELIVERED }, second],
      { now: MORNING_NOW }
    )
    expect(afterFirst.delivery.id).toBe('same-2')

    const empty = selectNextDelivery([], { now: MORNING_NOW })
    expect(empty).toMatchObject({
      delivery: null,
      candidate: null,
      ranked: [],
      upcoming: [],
      hasAvailableNow: false,
      proximityStatus: PROXIMITY_STATUS.NO_DELIVERY
    })
  })

  it('aplica provedor de distância customizado sem alterar contrato público', () => {
    const distanceKm = vi.fn(() => 42)
    const result = selectNextDelivery(
      [makeDelivery({ id: 'a', sequence: 1 }), makeDelivery({ id: 'b', sequence: 2 })],
      {
        now: MORNING_NOW,
        driverLocation: { latitude: -29.6, longitude: -51 },
        distanceProvider: { id: 'osrm-fake', label: 'OSRM', isEstimate: false, distanceKm }
      }
    )

    expect(result.distanceProvider).toMatchObject({ id: 'osrm-fake', isEstimate: false })
    expect(result.candidate.distanceKm).toBe(42)
    expect(distanceKm).toHaveBeenCalled()
  })
})
