import { db } from '../../database/db'
import { nowISO, todayISO } from '../../utils/dates'
import { APP_NAME } from '../../constants/app'

export const BACKUP_VERSION = 1

export async function createBackup() {
  const [settings, clients, loads, deliveries, events] = await Promise.all([
    db.settings.toArray(),
    db.clients.toArray(),
    db.loads.toArray(),
    db.deliveries.toArray(),
    db.events.toArray()
  ])

  return {
    app: APP_NAME,
    version: BACKUP_VERSION,
    exportedAt: nowISO(),
    data: {
      settings,
      clients,
      loads,
      deliveries,
      events
    }
  }
}

export function validateBackup(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('O arquivo não contém um backup válido.')
  }

  if (payload.app !== APP_NAME) {
    throw new Error('Este arquivo não pertence ao DINAMICO.')
  }

  if (payload.version !== BACKUP_VERSION) {
    throw new Error('A versão do backup não é compatível com esta versão do aplicativo.')
  }

  const data = payload.data
  if (!data || typeof data !== 'object') {
    throw new Error('O backup não contém a seção de dados.')
  }

  for (const table of ['settings', 'clients', 'loads', 'deliveries', 'events']) {
    if (!Array.isArray(data[table])) {
      throw new Error(`O backup está incompleto: tabela "${table}" ausente.`)
    }
  }

  return payload
}

export async function importBackup(payload) {
  const validated = validateBackup(payload)

  await db.transaction(
    'rw',
    [db.settings, db.clients, db.loads, db.deliveries, db.events],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.clients.clear(),
        db.loads.clear(),
        db.deliveries.clear(),
        db.events.clear()
      ])

      if (validated.data.settings.length) await db.settings.bulkPut(validated.data.settings)
      if (validated.data.clients.length) await db.clients.bulkPut(validated.data.clients)
      if (validated.data.loads.length) await db.loads.bulkPut(validated.data.loads)
      if (validated.data.deliveries.length) await db.deliveries.bulkPut(validated.data.deliveries)
      if (validated.data.events.length) await db.events.bulkPut(validated.data.events)
    }
  )

  return {
    clients: validated.data.clients.length,
    loads: validated.data.loads.length,
    deliveries: validated.data.deliveries.length
  }
}

export function downloadBackup(payload) {
  const json = JSON.stringify(payload, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `dinamico-backup-${todayISO()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function exportBackupFile() {
  const payload = await createBackup()
  downloadBackup(payload)
  return payload
}
