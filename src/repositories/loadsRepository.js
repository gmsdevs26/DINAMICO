import { DELIVERY_STATUS, isReturnStatus } from '../constants/deliveryStatus'
import { db } from '../database/db'
import { nowISO } from '../utils/dates'
import { createId } from '../utils/id'
import { normalizeText } from '../utils/text'

export async function listAllLoads() {
  return db.loads.toArray()
}

export async function listActiveLoads() {
  const loads = await db.loads.where('status').equals('active').toArray()
  return loads.sort((first, second) =>
    String(second.createdAt ?? '').localeCompare(String(first.createdAt ?? ''))
  )
}

export async function getActiveLoad() {
  const loads = await listActiveLoads()
  return loads[0] ?? null
}

export async function listCompletedLoads() {
  const loads = await db.loads.where('status').equals('completed').toArray()

  return loads.sort((first, second) => {
    const dateComparison = String(second.departureDate ?? '').localeCompare(
      String(first.departureDate ?? '')
    )

    if (dateComparison !== 0) return dateComparison

    return String(second.createdAt ?? '').localeCompare(String(first.createdAt ?? ''))
  })
}

export async function getLoad(id) {
  if (!id) return null
  return db.loads.get(id)
}

export async function findByNumber(number) {
  const normalized = normalizeText(number)
  if (!normalized) return null

  const loads = await db.loads.toArray()
  return loads.find((load) => normalizeText(load.number) === normalized) ?? null
}

export async function createLoadWithDeliveries(loadValues, deliveryValues) {
  const now = nowISO()
  const loadId = loadValues.id ?? createId('load')

  const load = {
    ...loadValues,
    id: loadId,
    status: 'active',
    startedAt: loadValues.startedAt ?? now,
    completedAt: null,
    createdAt: now,
    updatedAt: now
  }

  const deliveries = deliveryValues.map((delivery, index) => ({
    ...delivery,
    id: delivery.id ?? createId('del'),
    loadId,
    sequence: index + 1,
    status: delivery.status ?? DELIVERY_STATUS.PENDING,
    completedAt: delivery.completedAt ?? null,
    occurrence: delivery.occurrence ?? '',
    occurrenceReason: delivery.occurrenceReason ?? '',
    occurrenceAt: delivery.occurrenceAt ?? null,
    createdAt: now,
    updatedAt: now,
    statusUpdatedAt: delivery.statusUpdatedAt ?? now
  }))

  await db.transaction('rw', [db.loads, db.deliveries], async () => {
    await db.loads.add(load)
    if (deliveries.length) await db.deliveries.bulkAdd(deliveries)
  })

  return { load, deliveries }
}

export async function finalizeLoad(id) {
  return db.transaction('rw', [db.loads, db.deliveries], async () => {
    const deliveries = await db.deliveries.where('loadId').equals(id).toArray()
    const pending = deliveries.filter(
      (delivery) =>
        delivery.status !== DELIVERY_STATUS.DELIVERED && !isReturnStatus(delivery.status)
    ).length

    if (pending > 0) {
      throw new Error(
        `Ainda existem ${pending} entrega(s) pendente(s). Resolva todas antes de finalizar a carga.`
      )
    }

    const completedAt = nowISO()

    await db.loads.update(id, {
      status: 'completed',
      completedAt,
      updatedAt: completedAt
    })

    return db.loads.get(id)
  })
}

export async function updateLoad(id, values) {
  await db.loads.update(id, {
    ...values,
    updatedAt: nowISO()
  })

  return getLoad(id)
}

export async function deleteLoadCascade(id) {
  await db.transaction('rw', [db.loads, db.deliveries, db.events], async () => {
    await db.deliveries.where('loadId').equals(id).delete()
    await db.events.where('loadId').equals(id).delete()
    await db.loads.delete(id)
  })
}
