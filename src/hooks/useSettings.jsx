import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createDefaultSettings, STORAGE_KEYS } from '../constants/app'
import { getSettings, mergeSettings, saveSettings } from '../repositories/settingsRepository'

const SettingsContext = createContext(null)

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => createDefaultSettings())
  const [loading, setLoading] = useState(true)
  const settingsRef = useRef(settings)

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    let active = true

    getSettings()
      .then((saved) => {
        if (active) setSettings(saved)
      })
      .catch(() => {
        if (active) setSettings(createDefaultSettings())
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
    document.documentElement.style.colorScheme = settings.theme === 'dark' ? 'dark' : 'light'
    localStorage.setItem(STORAGE_KEYS.theme, settings.theme)

    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', settings.theme === 'dark' ? '#0B1220' : '#F4F6F9')
    }
  }, [settings.theme])

  const updateSettings = useCallback(async (partial) => {
    const current = settingsRef.current
    const next = mergeSettings({
      ...current,
      ...partial,
      windows: {
        morning: { ...current.windows.morning, ...(partial.windows?.morning ?? {}) },
        afternoon: { ...current.windows.afternoon, ...(partial.windows?.afternoon ?? {}) },
        allday: { ...current.windows.allday, ...(partial.windows?.allday ?? {}) }
      }
    })

    const saved = await saveSettings(next)
    settingsRef.current = saved
    setSettings(saved)
    return saved
  }, [])

  const toggleTheme = useCallback(async () => {
    const nextTheme = settingsRef.current.theme === 'dark' ? 'light' : 'dark'
    return updateSettings({ theme: nextTheme })
  }, [updateSettings])

  const value = useMemo(
    () => ({ settings, loading, updateSettings, toggleTheme }),
    [settings, loading, updateSettings, toggleTheme]
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const context = useContext(SettingsContext)

  if (!context) {
    throw new Error('useSettings deve ser usado dentro de SettingsProvider.')
  }

  return context
}
