import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllData, db } from '../database/db'
import {
  bulkCreateClients,
  createClient,
  deleteClient,
  findByInternalCode,
  getClient,
  isInternalCodeTaken,
  listClients,
  updateClient
} from '../repositories/clientsRepository'
import {
  createDelivery,
  deleteDelivery,
  getDelivery,
  listDeliveriesByLoad,
  reorderDeliveries,
  updateDelivery
} from '../repositories/deliveriesRepository'
import {
  createLoadWithDeliveries,
  deleteLoadCascade,
  finalizeLoad,
  findByNumber,
  getActiveLoad,
  getLoad,
  listActiveLoads,
  listCompletedLoads,
  updateLoad
} from '../repositories/loadsRepository'
import {
  applyStatusAction,
  getLatestEvent,
  registerOccurrence,
  undoLastEvent
} from '../repositories/deliveriesRepository'

const clientValues = {
  internalCode: 'C001',
  name: 'Mercado Central',
  street: 'Rua das Palmeiras',
  number: '120',
  district: 'Centro',
  city: 'Campo Bom',
  state: 'RS',
  usualReceivingPeriod: 'morning'
}

const loadValues = {
  number: '2026-001',
  driverName: 'João da Silva',
  vehicle: 'Volkswagen Delivery',
  plate: 'ABC1D23',
  departureDate: '2026-12-19',
  departureTime: '06:50',
  originAddress: 'Campo Bom, RS, Brasil',
  defaultUnloadMinutes: 15
}

function deliveryValues(overrides = {}) {
  return {
    invoiceNumber: '000123',
    invoiceSeries: '1',
    clientName: 'Mercado Central',
    street: 'Rua das Palmeiras',
    number: '120',
    district: 'Centro',
    city: 'Campo Bom',
    state: 'RS',
    windowStart: '08:00',
    windowEnd: '12:00',
    status: 'pending',
    ...overrides
  }
}

beforeEach(async () => {
  await clearAllData()
})

describe('clientsRepository', () => {
  it('cadastra, busca por código interno, atualiza e exclui clientes', async () => {
    const client = await createClient({ ...clientValues, internalCode: ' c001 ' })

    expect(client.id).toBeTruthy()
    expect(await getClient(client.id)).toMatchObject({ name: 'Mercado Central' })
    expect(await findByInternalCode('C001')).toMatchObject({ id: client.id })
    expect(await findByInternalCode('  ')).toBeNull()
    expect(await isInternalCodeTaken('c001')).toBe(true)
    expect(await isInternalCodeTaken('c001', client.id)).toBe(false)

    const updated = await updateClient(client.id, { name: 'Mercado Central Ltda' })
    expect(updated.name).toBe('Mercado Central Ltda')

    await deleteClient(client.id)
    expect(await getClient(client.id)).toBeUndefined()
  })

  it('ordena clientes por nome e suporta criação em lote', async () => {
    await bulkCreateClients([
      { id: 'c2', internalCode: 'C002', name: 'Zebra' },
      { id: 'c3', internalCode: 'C003', name: 'Açougue' }
    ])

    expect((await listClients()).map((client) => client.id)).toEqual(['c3', 'c2'])
    expect(await db.clients.count()).toBe(2)
  })
})

describe('loadsRepository e entregas', () => {
  it('cria carga ativa com entregas sequenciadas e finaliza', async () => {
    const { load, deliveries } = await createLoadWithDeliveries(loadValues, [
      deliveryValues({ id: 'del-1', invoiceNumber: '1001' }),
      deliveryValues({ id: 'del-2', invoiceNumber: '1002', number: '200' })
    ])

    expect(load.status).toBe('active')
    expect(deliveries.map((delivery) => delivery.sequence)).toEqual([1, 2])
    expect(deliveries.every((delivery) => delivery.status === 'pending')).toBe(true)
    expect((await getActiveLoad()).id).toBe(load.id)
    expect(await listActiveLoads()).toHaveLength(1)
    expect(await findByNumber(' 2026-001 ')).toMatchObject({ id: load.id })

    const updated = await updateLoad(load.id, { driverName: 'Maria Souza' })
    expect(updated.driverName).toBe('Maria Souza')

    await expect(finalizeLoad(load.id)).rejects.toThrow(/pendente/i)
    expect((await getLoad(load.id)).status).toBe('active')

    await applyStatusAction(load.id, ['del-1', 'del-2'], 'delivered', 'Entrega confirmada')
    await finalizeLoad(load.id)
    expect(await listActiveLoads()).toHaveLength(0)
    expect(await getActiveLoad()).toBeNull()
    expect((await listCompletedLoads()).map((item) => item.id)).toEqual([load.id])
    expect((await getLoad(load.id)).status).toBe('completed')
  })

  it('adiciona, edita, reordena e exclui entregas mantendo sequência', async () => {
    const { load } = await createLoadWithDeliveries(loadValues, [
      deliveryValues({ id: 'del-1', invoiceNumber: '1001' }),
      deliveryValues({ id: 'del-2', invoiceNumber: '1002' })
    ])

    const third = await createDelivery(load.id, deliveryValues({ id: 'del-3', invoiceNumber: '1003' }))
    expect(third.sequence).toBe(3)

    await updateDelivery('del-1', { notes: 'Entregar na doca' })
    expect((await getDelivery('del-1')).notes).toBe('Entregar na doca')

    await reorderDeliveries(load.id, ['del-3', 'del-1', 'del-2'])
    let ordered = await listDeliveriesByLoad(load.id)
    expect(ordered.map((item) => item.id)).toEqual(['del-3', 'del-1', 'del-2'])
    expect(ordered.map((item) => item.sequence)).toEqual([1, 2, 3])

    await deleteDelivery('del-1')
    ordered = await listDeliveriesByLoad(load.id)
    expect(ordered.map((item) => item.id)).toEqual(['del-3', 'del-2'])
    expect(ordered.map((item) => item.sequence)).toEqual([1, 2])
  })

  it('exclui carga em cascata com entregas e eventos', async () => {
    const { load } = await createLoadWithDeliveries(loadValues, [
      deliveryValues({ id: 'del-1' })
    ])
    await applyStatusAction(load.id, ['del-1'], 'delivered', 'Entrega confirmada')

    await deleteLoadCascade(load.id)

    expect(await db.loads.count()).toBe(0)
    expect(await db.deliveries.count()).toBe(0)
    expect(await db.events.count()).toBe(0)
  })
})

describe('ações de situação, ocorrência e desfazer', () => {
  it('atualiza situação, registra evento e desfaz em ordem', async () => {
    const { load } = await createLoadWithDeliveries(loadValues, [
      deliveryValues({ id: 'del-1', status: 'pending' })
    ])

    const result = await applyStatusAction(load.id, ['del-1'], 'delivered', 'Entrega confirmada')
    expect(result).toMatchObject({ count: 1, label: 'Entrega confirmada' })
    expect((await getDelivery('del-1')).status).toBe('delivered')
    expect((await getDelivery('del-1')).completedAt).toBeTruthy()
    expect((await getLatestEvent(load.id)).label).toBe('Entrega confirmada')

    const occurrenceResult = await registerOccurrence(
      load.id,
      ['del-1'],
      '  Cliente estava fechado  '
    )
    expect(occurrenceResult).toMatchObject({ count: 1, label: 'Ocorrência registrada' })
    expect((await getDelivery('del-1')).occurrence).toBe('Cliente estava fechado')

    const undoneOccurrence = await undoLastEvent(load.id)
    expect(undoneOccurrence).toMatchObject({ label: 'Ocorrência registrada', restoredCount: 1 })
    expect((await getDelivery('del-1')).occurrence).toBe('')
    expect((await getDelivery('del-1')).status).toBe('delivered')

    const undoneStatus = await undoLastEvent(load.id)
    expect(undoneStatus).toMatchObject({ label: 'Entrega confirmada', restoredCount: 1 })
    expect((await getDelivery('del-1')).status).toBe('pending')
    expect((await getDelivery('del-1')).completedAt).toBeNull()
    expect(await getLatestEvent(load.id)).toBeNull()
    expect(await undoLastEvent(load.id)).toBeNull()
  })

  it('registra devolução com motivo e descrição e desfaz tudo em um único evento', async () => {
    const { load } = await createLoadWithDeliveries(loadValues, [
      deliveryValues({ id: 'del-return' })
    ])

    const result = await applyStatusAction(
      load.id,
      ['del-return'],
      'partial_return',
      'Devolução parcial',
      { occurrence: '  Caixa amassada  ', occurrenceReason: '  Avaria  ' }
    )

    expect(result).toMatchObject({
      count: 1,
      label: 'Devolução parcial'
    })
    expect(await getDelivery('del-return')).toMatchObject({
      status: 'partial_return',
      occurrence: 'Caixa amassada',
      occurrenceReason: 'Avaria',
      completedAt: null
    })
    expect((await getDelivery('del-return')).occurrenceAt).toBeTruthy()

    const undone = await undoLastEvent(load.id)
    expect(undone).toMatchObject({ label: 'Devolução parcial', restoredCount: 1 })
    expect(await getDelivery('del-return')).toMatchObject({
      status: 'pending',
      occurrence: '',
      occurrenceReason: '',
      occurrenceAt: null,
      completedAt: null
    })
    expect(await getLatestEvent(load.id)).toBeNull()
  })

  it('rejeita situação inválida, ocorrência vazia e ids inexistentes', async () => {
    const { load } = await createLoadWithDeliveries(loadValues, [
      deliveryValues({ id: 'del-1' })
    ])

    await expect(
      applyStatusAction(load.id, ['del-1'], 'desconhecido', 'Teste')
    ).rejects.toThrow(/situação de entrega inválida/i)

    await expect(registerOccurrence(load.id, ['del-1'], '   ')).rejects.toThrow(
      /descreva a ocorrência/i
    )

    await expect(
      applyStatusAction(load.id, ['nao-existe'], 'delivered', 'Teste')
    ).rejects.toThrow(/nenhuma entrega encontrada/i)

    await expect(registerOccurrence(load.id, ['nao-existe'], 'Teste')).rejects.toThrow(
      /nenhuma entrega encontrada/i
    )
  })
})
