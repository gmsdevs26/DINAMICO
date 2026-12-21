import { db } from '../database/db'

export async function listEventsByLoad(loadId) {
  if (!loadId) return []
  return db.events.where('loadId').equals(loadId).sortBy('createdAt')
}

export async function getLatestEvent(loadId) {
  if (!loadId) return null

  const events = await db.events.where('loadId').equals(loadId).toArray()
  if (!events.length) return null

  return events.sort((first, second) => second.id - first.id)[0]
}

export async function deleteEventsByLoad(loadId) {
  await db.events.where('loadId').equals(loadId).delete()
}
