import Dexie from 'dexie'

export const DB_NAME = 'dinamico'

export const db = new Dexie(DB_NAME)

db.version(1).stores({
  settings: 'key',
  clients: 'id, internalCode, name, updatedAt',
  loads: 'id, number, status, departureDate, createdAt',
  deliveries: 'id, loadId, sequence, status, invoiceNumber, clientId, internalCode',
  events: '++id, loadId, createdAt'
})

export async function clearAllData() {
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
    }
  )
}
