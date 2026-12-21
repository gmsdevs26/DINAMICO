import { describe, expect, it } from 'vitest'
import {
  buildStops,
  computeLoadStats,
  findGroupingSuggestions,
  findNextDelivery,
  findNextStop,
  flattenStops,
  sortDeliveriesForRoute
} from '../services/routing/routeEngine'
import { DELIVERY_STATUS, getStatusMeta } from '../constants/deliveryStatus'

let counter = 0

function makeDelivery(overrides = {}) {
  counter += 1

  return {
    id: `delivery-${counter}`,
    invoiceNumber: `NF-${counter}`,
    invoiceSeries: '1',
    clientName: 'Cliente Teste',
    street: 'Rua das Palmeiras',
    number: '100',
    complement: '',
    district: 'Centro',
    city: 'Campo Bom',
    state: 'RS',
    notes: '',
    occurrence: '',
    receivingPeriod: 'morning',
    windowStart: '08:00',
    windowEnd: '12:00',
    status: DELIVERY_STATUS.PENDING,
    sequence: counter,
    ...overrides
  }
}

describe('routeEngine - agrupamento de paradas', () => {
  it('agrupa notas do mesmo endereço com horários compatíveis', () => {
    const first = makeDelivery({ sequence: 1, invoiceNumber: '1001' })
    const second = makeDelivery({ sequence: 2, invoiceNumber: '1002' })
    const third = makeDelivery({
      sequence: 3,
      invoiceNumber: '1003',
      windowStart: '10:00',
      windowEnd: '14:00'
    })

    const stops = buildStops([first, second, third])

    expect(stops).toHaveLength(1)
    expect(stops[0].totalNotes).toBe(3)
    expect(stops[0].deliveries.map((item) => item.invoiceNumber)).toEqual([
      '1001',
      '1002',
      '1003'
    ])
    expect(stops[0].sequence).toBe(1)
  })

  it('agrupa entregas pelo mesmo endereço em texto livre', () => {
    const freeAddress = {
      street: '',
      number: '',
      complement: '',
      district: '',
      city: '',
      state: '',
      zip: '',
      latitude: '',
      longitude: ''
    }
    const first = makeDelivery({
      ...freeAddress,
      sequence: 1,
      addressText: 'Rua das Flores, 10 - Centro, Campo Bom - RS'
    })
    const second = makeDelivery({
      ...freeAddress,
      sequence: 2,
      addressText: '  rua das flores, 10 - centro, campo bom - rs  '
    })
    const third = makeDelivery({
      ...freeAddress,
      sequence: 3,
      addressText: 'Rua das Flores, 20 - Centro, Campo Bom - RS'
    })

    const stops = buildStops([first, second, third])

    expect(stops).toHaveLength(2)
    expect(stops[0].totalNotes).toBe(2)
    expect(stops[1].totalNotes).toBe(1)
  })

  it('não agrupa endereços diferentes, mesmo com horários iguais', () => {
    const first = makeDelivery({ sequence: 1, number: '100' })
    const second = makeDelivery({ sequence: 2, number: '200' })

    const stops = buildStops([first, second])

    expect(stops).toHaveLength(2)
    expect(stops[0].totalNotes).toBe(1)
    expect(stops[1].totalNotes).toBe(1)
  })

  it('não agrupa o mesmo endereço quando os horários não são compatíveis', () => {
    const morning = makeDelivery({ sequence: 1, windowStart: '08:00', windowEnd: '12:00' })
    const afternoon = makeDelivery({
      sequence: 2,
      windowStart: '13:00',
      windowEnd: '18:00',
      receivingPeriod: 'afternoon'
    })

    const stops = buildStops([morning, afternoon])

    expect(stops).toHaveLength(2)
    expect(stops[0].windowStart).toBe('08:00')
    expect(stops[1].windowStart).toBe('13:00')
  })

  it('sugere agrupamento somente para endereços iguais com horários compatíveis', () => {
    const suggestions = findGroupingSuggestions([
      makeDelivery({ street: 'Rua A', number: '10' }),
      makeDelivery({ street: 'Rua A', number: '10', windowStart: '11:00', windowEnd: '14:00' }),
      makeDelivery({ street: 'Rua B', number: '20' }),
      makeDelivery({
        street: 'Rua C',
        number: '30',
        windowStart: '08:00',
        windowEnd: '12:00'
      }),
      makeDelivery({
        street: 'Rua C',
        number: '30',
        windowStart: '13:00',
        windowEnd: '18:00'
      })
    ])

    expect(suggestions).toHaveLength(1)
    expect(suggestions[0].totalNotes).toBe(2)
    expect(suggestions[0].address.street).toBe('Rua A')
  })

  it('identifica a próxima parada com nota pendente e ignora as concluídas', () => {
    const stops = buildStops([
      makeDelivery({ sequence: 1, status: DELIVERY_STATUS.DELIVERED }),
      makeDelivery({ sequence: 2, street: 'Rua B', number: '20', status: DELIVERY_STATUS.PENDING }),
      makeDelivery({ sequence: 3, street: 'Rua C', number: '30', status: DELIVERY_STATUS.PENDING })
    ])

    const nextStop = findNextStop(stops)

    expect(nextStop.sequence).toBe(2)
    expect(nextStop.address.street).toBe('Rua B')
    expect(flattenStops(stops)).toHaveLength(3)
  })

  it('retorna null quando não há notas pendentes nem clientes fechados', () => {
    const stops = buildStops([
      makeDelivery({ status: DELIVERY_STATUS.DELIVERED }),
      makeDelivery({ street: 'Rua B', number: '20', status: DELIVERY_STATUS.FULL_RETURN })
    ])

    expect(findNextStop(stops)).toBeNull()
    expect(findNextDelivery(stops)).toBeNull()
  })

  it('mantém cliente fechado como próxima parada para nova tentativa', () => {
    const stops = buildStops([
      makeDelivery({ sequence: 1, status: DELIVERY_STATUS.DELIVERED }),
      makeDelivery({ sequence: 2, street: 'Rua B', number: '20', status: DELIVERY_STATUS.CLOSED })
    ])

    expect(findNextStop(stops).sequence).toBe(2)
    expect(findNextDelivery(stops).status).toBe(DELIVERY_STATUS.CLOSED)
  })

  it('escolhe a próxima nota individual priorizando pendentes', () => {
    const stops = buildStops([
      makeDelivery({ sequence: 1, invoiceNumber: '2001', status: DELIVERY_STATUS.CLOSED }),
      makeDelivery({
        sequence: 2,
        street: 'Rua B',
        number: '20',
        invoiceNumber: '2002',
        status: DELIVERY_STATUS.PENDING
      }),
      makeDelivery({
        sequence: 3,
        street: 'Rua C',
        number: '30',
        invoiceNumber: '2003',
        status: DELIVERY_STATUS.PENDING
      })
    ])

    expect(findNextDelivery(stops).invoiceNumber).toBe('2002')
  })
})

describe('status das entregas', () => {
  it('usa Feito em verde e Cliente fechado em laranja', () => {
    expect(getStatusMeta(DELIVERY_STATUS.DELIVERED)).toEqual({
      label: 'Feito',
      tone: 'success'
    })
    expect(getStatusMeta(DELIVERY_STATUS.CLOSED)).toEqual({
      label: 'Cliente fechado',
      tone: 'warning'
    })
  })
})

describe('routeEngine - estatísticas e ordenação', () => {
  it('calcula estatísticas de situação das entregas corretamente', () => {
    const deliveries = [
      makeDelivery({ street: 'Rua 1', number: '1', status: DELIVERY_STATUS.DELIVERED }),
      makeDelivery({
        street: 'Rua 2',
        number: '2',
        status: DELIVERY_STATUS.PENDING,
        occurrence: 'Avaria na embalagem'
      }),
      makeDelivery({ street: 'Rua 3', number: '3', status: DELIVERY_STATUS.CLOSED }),
      makeDelivery({ street: 'Rua 4', number: '4', status: DELIVERY_STATUS.SKIPPED }),
      makeDelivery({ street: 'Rua 5', number: '5', status: DELIVERY_STATUS.PARTIAL_RETURN }),
      makeDelivery({ street: 'Rua 6', number: '6', status: DELIVERY_STATUS.FULL_RETURN })
    ]

    const stats = computeLoadStats(deliveries)

    expect(stats).toMatchObject({
      total: 6,
      stops: 6,
      delivered: 1,
      waiting: 1,
      pending: 3,
      closed: 1,
      skipped: 1,
      returns: 2,
      occurrences: 3,
      progress: 17
    })
  })

  it('retorna estatísticas zeradas para carga vazia', () => {
    expect(computeLoadStats([])).toMatchObject({
      total: 0,
      stops: 0,
      delivered: 0,
      pending: 0,
      returns: 0,
      occurrences: 0,
      progress: 0
    })
  })

  it('ordena entregas por horário e reatribui sequência', () => {
    const sorted = sortDeliveriesForRoute([
      makeDelivery({ sequence: 1, windowStart: '13:00', windowEnd: '18:00' }),
      makeDelivery({ sequence: 2, windowStart: '08:00', windowEnd: '12:00' }),
      makeDelivery({ sequence: 3, windowStart: '10:00', windowEnd: '14:00' })
    ])

    expect(sorted.map((delivery) => delivery.windowStart)).toEqual(['08:00', '10:00', '13:00'])
    expect(sorted.map((delivery) => delivery.sequence)).toEqual([1, 2, 3])
  })
})
