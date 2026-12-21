import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllData, db } from '../database/db'
import { createClient, listClients } from '../repositories/clientsRepository'
import {
  applyStatusAction,
  getDelivery
} from '../repositories/deliveriesRepository'
import { createLoadWithDeliveries } from '../repositories/loadsRepository'
import {
  BACKUP_VERSION,
  createBackup,
  importBackup,
  validateBackup
} from '../services/storage/backup'

beforeEach(async () => {
  await clearAllData()
})

describe('backup local em JSON', () => {
  it('exporta dados no formato esperado incluindo eventos', async () => {
    await createClient({ id: 'c1', internalCode: 'C001', name: 'Mercado' })
    const { load } = await createLoadWithDeliveries(
      {
        id: 'load-1',
        number: '2026-001',
        driverName: 'João',
        vehicle: 'Delivery',
        departureDate: '2026-12-19',
        departureTime: '07:00',
        originAddress: 'Campo Bom, RS'
      },
      [
        { id: 'd1', invoiceNumber: '1001', clientName: 'Mercado' },
        { id: 'd2', invoiceNumber: '1002', clientName: 'Mercado' }
      ]
    )
    await applyStatusAction(load.id, ['d1'], 'delivered', 'Entrega confirmada')

    const backup = await createBackup()

    expect(backup.app).toBe('DINAMICO')
    expect(backup.version).toBe(BACKUP_VERSION)
    expect(backup.exportedAt).toBeTruthy()
    expect(backup.data.settings).toEqual([])
    expect(backup.data.clients).toHaveLength(1)
    expect(backup.data.loads).toHaveLength(1)
    expect(backup.data.deliveries).toHaveLength(2)
    expect(backup.data.events).toHaveLength(1)
    expect(() => validateBackup(backup)).not.toThrow()
  })

  it('rejeita backups inválidos, de outro aplicativo, versão ou incompletos', () => {
    expect(() => validateBackup(null)).toThrow(/não contém um backup válido/i)
    expect(() => validateBackup({ app: 'OUTRO', version: 1, data: {} })).toThrow(
      /não pertence ao DINAMICO/i
    )
    expect(() =>
      validateBackup({ app: 'DINAMICO', version: 99, data: {} })
    ).toThrow(/versão do backup/i)
    expect(() =>
      validateBackup({
        app: 'DINAMICO',
        version: 1,
        data: { settings: [], clients: [], loads: [], deliveries: [] }
      })
    ).toThrow(/tabela "events" ausente/i)
  })

  it('importa backup substituindo todos os dados existentes', async () => {
    await createClient({ id: 'c1', internalCode: 'C001', name: 'Mercado' })
    await createLoadWithDeliveries(
      {
        id: 'load-1',
        number: '2026-001',
        driverName: 'João',
        vehicle: 'Delivery',
        departureDate: '2026-12-19',
        departureTime: '07:00',
        originAddress: 'Campo Bom, RS'
      },
      [{ id: 'd1', invoiceNumber: '1001', clientName: 'Mercado' }]
    )
    const backup = await createBackup()

    await createClient({ id: 'c2', internalCode: 'C002', name: 'Cliente Extra' })
    await applyStatusAction('load-1', ['d1'], 'delivered', 'Entrega confirmada')
    expect(await db.clients.count()).toBe(2)

    const summary = await importBackup(backup)

    expect(summary).toEqual({ clients: 1, loads: 1, deliveries: 1 })
    expect((await listClients()).map((client) => client.id)).toEqual(['c1'])
    expect((await getDelivery('d1')).status).toBe('pending')
    expect(await db.events.count()).toBe(0)
    expect(await db.loads.count()).toBe(1)
  })
})
