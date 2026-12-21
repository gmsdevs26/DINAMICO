import { DELIVERY_STATUS, DELIVERY_STATUS_META } from '../constants/deliveryStatus'
import { db } from '../database/db'
import { nowISO } from '../utils/dates'
import { createId } from '../utils/id'

function buildPreviousState(delivery) {
  return {
    id: delivery.id,
    status: delivery.status,
    completedAt: delivery.completedAt ?? null,
    statusUpdatedAt: delivery.statusUpdatedAt ?? null,
    occurrence: delivery.occurrence ?? '',
    occurrenceReason: delivery.occurrenceReason ?? '',
    occurrenceAt: delivery.occurrenceAt ?? null,
    updatedAt: delivery.updatedAt ?? null
  }
}

export async function listDeliveriesByLoad(loadId) {
  if (!loadId) return []
  return db.deliveries.where('loadId').equals(loadId).sortBy('sequence')
}

export async function listAllDeliveries() {
  return db.deliveries.toArray()
}

export async function getDelivery(id) {
  return db.deliveries.get(id)
}

export async function createDelivery(loadId, values) {
  const now = nowISO()
  const existing = await db.deliveries.where('loadId').equals(loadId).toArray()
  const nextSequence = existing.reduce((max, item) => Math.max(max, item.sequence ?? 0), 0) + 1

  const delivery = {
    ...values,
    id: values.id ?? createId('del'),
    loadId,
    sequence: values.sequence ?? nextSequence,
    status: values.status ?? DELIVERY_STATUS.PENDING,
    completedAt: values.completedAt ?? null,
    occurrence: values.occurrence ?? '',
    occurrenceReason: values.occurrenceReason ?? '',
    occurrenceAt: values.occurrenceAt ?? null,
    createdAt: now,
    updatedAt: now,
    statusUpdatedAt: values.statusUpdatedAt ?? now
  }

  await db.deliveries.add(delivery)
  return delivery
}

export async function updateDelivery(id, values) {
  await db.deliveries.update(id, {
    ...values,
    updatedAt: nowISO()
  })

  return getDelivery(id)
}

export async function deleteDelivery(id) {
  await db.transaction('rw', db.deliveries, async () => {
    const delivery = await db.deliveries.get(id)
    if (!delivery) return

    await db.deliveries.delete(id)

    const remaining = await db.deliveries.where('loadId').equals(delivery.loadId).sortBy('sequence')

    await Promise.all(
      remaining.map((item, index) =>
        item.sequence === index + 1
          ? null
          : db.deliveries.update(item.id, { sequence: index + 1, updatedAt: nowISO() })
      )
    )
  })
}

export async function reorderDeliveries(loadId, orderedIds) {
  await db.transaction('rw', db.deliveries, async () => {
    await Promise.all(
      orderedIds.map((id, index) =>
        db.deliveries.update(id, { sequence: index + 1, updatedAt: nowISO() })
      )
    )
  })
}

export async function applyStatusAction(loadId, deliveryIds, status, label, options = {}) {
  if (!DELIVERY_STATUS_META[status]) {
    throw new Error('Situação de entrega inválida.')
  }

  const occurrence = String(options.occurrence ?? '').trim()
  const occurrenceReason = String(options.occurrenceReason ?? '').trim()
  const hasOccurrence = Boolean(occurrence || occurrenceReason)

  return db.transaction('rw', [db.deliveries, db.events], async () => {
    const currentDeliveries = await db.deliveries.bulkGet(deliveryIds)
    const existingDeliveries = currentDeliveries.filter(Boolean)

    if (!existingDeliveries.length) {
      throw new Error('Nenhuma entrega encontrada para atualizar.')
    }

    const now = nowISO()
    const previousStates = existingDeliveries.map(buildPreviousState)

    await Promise.all(
      existingDeliveries.map((delivery) =>
        db.deliveries.update(delivery.id, {
          status,
          completedAt: status === DELIVERY_STATUS.DELIVERED ? now : null,
          statusUpdatedAt: now,
          ...(hasOccurrence ? { occurrence, occurrenceReason, occurrenceAt: now } : {}),
          updatedAt: now
        })
      )
    )

    const event = {
      loadId,
      deliveryIds: existingDeliveries.map((delivery) => delivery.id),
      previousStates,
      label,
      createdAt: now
    }

    const eventId = await db.events.add(event)

    return {
      eventId,
      count: existingDeliveries.length,
      label,
      appliedAt: now,
      completedAt: status === DELIVERY_STATUS.DELIVERED ? now : null
    }
  })
}

export async function registerOccurrence(loadId, deliveryIds, occurrence, reason = '') {
  const text = String(occurrence ?? '').trim()
  const occurrenceReason = String(reason ?? '').trim()

  if (!text) {
    throw new Error('Descreva a ocorrência antes de salvar.')
  }

  return db.transaction('rw', [db.deliveries, db.events], async () => {
    const currentDeliveries = await db.deliveries.bulkGet(deliveryIds)
    const existingDeliveries = currentDeliveries.filter(Boolean)

    if (!existingDeliveries.length) {
      throw new Error('Nenhuma entrega encontrada para registrar a ocorrência.')
    }

    const now = nowISO()
    const previousStates = existingDeliveries.map(buildPreviousState)

    await Promise.all(
      existingDeliveries.map((delivery) =>
        db.deliveries.update(delivery.id, {
          occurrence: text,
          occurrenceReason,
          occurrenceAt: now,
          updatedAt: now
        })
      )
    )

    const event = {
      loadId,
      deliveryIds: existingDeliveries.map((delivery) => delivery.id),
      previousStates,
      label: 'Ocorrência registrada',
      createdAt: now
    }

    const eventId = await db.events.add(event)

    return { eventId, count: existingDeliveries.length, label: event.label }
  })
}

export async function getLatestEvent(loadId) {
  if (!loadId) return null

  const events = await db.events.where('loadId').equals(loadId).toArray()
  if (!events.length) return null

  return events.sort((first, second) => second.id - first.id)[0]
}

export async function undoLastEvent(loadId) {
  return db.transaction('rw', [db.deliveries, db.events], async () => {
    const events = await db.events.where('loadId').equals(loadId).toArray()
    if (!events.length) return null

    const event = events.sort((first, second) => second.id - first.id)[0]
    const existingDeliveries = (await db.deliveries.bulkGet(event.deliveryIds ?? [])).filter(Boolean)

    await Promise.all(
      existingDeliveries.map((delivery) => {
        const previous = event.previousStates?.find((state) => state.id === delivery.id)
        if (!previous) return null

        return db.deliveries.update(delivery.id, {
          status: previous.status,
          completedAt: previous.completedAt ?? null,
          statusUpdatedAt: previous.statusUpdatedAt ?? null,
          occurrence: previous.occurrence ?? '',
          occurrenceReason: previous.occurrenceReason ?? '',
          occurrenceAt: previous.occurrenceAt ?? null,
          updatedAt: nowISO()
        })
      })
    )

    await db.events.delete(event.id)

    return {
      label: event.label,
      restoredCount: existingDeliveries.length
    }
  })
}

export async function deleteDeliveriesByLoad(loadId) {
  await db.deliveries.where('loadId').equals(loadId).delete()
}
