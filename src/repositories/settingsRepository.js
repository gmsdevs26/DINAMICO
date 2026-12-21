import { createDefaultSettings } from '../constants/app'
import { db } from '../database/db'
import { nowISO } from '../utils/dates'

function mergeWindows(defaults, saved) {
  return {
    morning: { ...defaults.morning, ...(saved?.morning ?? {}) },
    afternoon: { ...defaults.afternoon, ...(saved?.afternoon ?? {}) },
    allday: { ...defaults.allday, ...(saved?.allday ?? {}) }
  }
}

export function mergeSettings(saved) {
  const defaults = createDefaultSettings()

  if (!saved) return defaults

  return {
    ...defaults,
    ...saved,
    key: 'app',
    windows: mergeWindows(defaults.windows, saved.windows)
  }
}

export async function getSettings() {
  const saved = await db.settings.get('app')
  return mergeSettings(saved)
}

export async function saveSettings(settings) {
  const payload = {
    ...mergeSettings(settings),
    key: 'app',
    updatedAt: nowISO()
  }

  await db.settings.put(payload)
  return payload
}
