import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllData, db } from '../database/db'
import { createClient, listClients } from '../repositories/clientsRepository'
import { listDeliveriesByLoad } from '../repositories/deliveriesRepository'
import { createLoadWithDeliveries, getActiveLoad, listAllLoads } from '../repositories/loadsRepository'
import {
  hasDemoData,
  removeDemoData,
  seedDemoData
} from '../services/storage/demoData'

beforeEach(async () => {
  await clearAllData()
})

describe('dados de demonstração', () => {
  it('carrega 12 clientes e 30 notas com 6 entregues e 1 cliente fechado', async () => {
    await seedDemoData()

    const loads = await listAllLoads()
    const activeLoad = await getActiveLoad()
    const deliveries = await listDeliveriesByLoad('demo-load')
    const demoCounts = await hasDemoData()

    expect(loads).toHaveLength(1)
    expect(activeLoad).toMatchObject({ id: 'demo-load', number: 'DEMO-001', isDemo: true })
    expect(deliveries).toHaveLength(30)
    expect(demoCounts).toEqual({ loads: 1, clients: 12 })
    expect(deliveries.filter((delivery) => delivery.status === 'delivered')).toHaveLength(6)
    expect(deliveries.filter((delivery) => delivery.status === 'closed')).toHaveLength(1)
    expect(deliveries.filter((delivery) => delivery.status === 'pending')).toHaveLength(23)

    const closed = deliveries.find((delivery) => delivery.status === 'closed')
    expect(closed.occurrence).toBeTruthy()
    expect(deliveries.map((delivery) => delivery.invoiceNumber)).toContain('DEMO-0001')
    expect(deliveries.map((delivery) => delivery.invoiceNumber)).toContain('DEMO-0030')
  })

  it('não carrega duas vezes enquanto os dados de demonstração existirem', async () => {
    await seedDemoData()
    await expect(seedDemoData()).rejects.toThrow(/já existem dados de demonstração/i)
  })

  it('bloqueia demonstração quando existe carga ativa real', async () => {
    await createLoadWithDeliveries(
      {
        id: 'real-load',
        number: '2026-050',
        driverName: 'Motorista',
        vehicle: 'Delivery',
        departureDate: '2026-12-19',
        departureTime: '07:00',
        originAddress: 'Campo Bom, RS'
      },
      [{ id: 'real-del-1', invoiceNumber: '5000', clientName: 'Cliente Real' }]
    )

    await expect(seedDemoData()).rejects.toThrow(/carga ativa/i)
  })

  it('remove somente dados de demonstração e preserva clientes reais', async () => {
    await createClient({ id: 'real-client', internalCode: 'REAL-1', name: 'Cliente Real' })
    await seedDemoData()

    const result = await removeDemoData()

    expect(result).toEqual({ loads: 1 })
    expect(await db.loads.count()).toBe(0)
    expect(await db.deliveries.count()).toBe(0)
    expect(await db.events.count()).toBe(0)
    expect((await listClients()).map((client) => client.id)).toEqual(['real-client'])
  })
})
