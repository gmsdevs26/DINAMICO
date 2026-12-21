import { db } from '../database/db'
import { nowISO } from '../utils/dates'
import { createId } from '../utils/id'
import { normalizeCode } from '../utils/text'

function sortClients(clients) {
  return [...clients].sort((first, second) =>
    String(first.name ?? '').localeCompare(String(second.name ?? ''), 'pt-BR', {
      sensitivity: 'base'
    })
  )
}

export async function listClients() {
  const clients = await db.clients.toArray()
  return sortClients(clients)
}

export async function getClient(id) {
  return db.clients.get(id)
}

export async function findByInternalCode(code) {
  const normalized = normalizeCode(code)
  if (!normalized) return null

  const clients = await db.clients.toArray()
  return clients.find((client) => normalizeCode(client.internalCode) === normalized) ?? null
}

export async function isInternalCodeTaken(code, excludeId = null) {
  const normalized = normalizeCode(code)
  if (!normalized) return false

  const clients = await db.clients.toArray()
  return clients.some(
    (client) => client.id !== excludeId && normalizeCode(client.internalCode) === normalized
  )
}

export async function createClient(values) {
  const now = nowISO()
  const client = {
    ...values,
    id: values.id ?? createId('cli'),
    createdAt: now,
    updatedAt: now
  }

  await db.clients.add(client)
  return client
}

export async function updateClient(id, values) {
  await db.clients.update(id, {
    ...values,
    updatedAt: nowISO()
  })

  return getClient(id)
}

export async function deleteClient(id) {
  await db.clients.delete(id)
}

export async function bulkCreateClients(clients) {
  if (!clients?.length) return

  const now = nowISO()
  const payload = clients.map((client) => ({
    ...client,
    createdAt: client.createdAt ?? now,
    updatedAt: client.updatedAt ?? now
  }))

  await db.clients.bulkAdd(payload)
}
