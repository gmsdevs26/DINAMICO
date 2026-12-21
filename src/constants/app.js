export const APP_NAME = 'DINAMICO'
export const APP_SLOGAN = 'Logística inteligente. Entregas eficientes.'
export const APP_VERSION = '2.0.0'

export const DEFAULT_RECEIVING_WINDOWS = Object.freeze({
  morning: Object.freeze({ start: '08:00', end: '12:00' }),
  afternoon: Object.freeze({ start: '13:00', end: '18:00' }),
  allday: Object.freeze({ start: '08:00', end: '18:00' })
})

export const RECEIVING_PERIODS = Object.freeze([
  { value: 'morning', label: 'Manhã' },
  { value: 'afternoon', label: 'Tarde' },
  { value: 'allday', label: 'Dia inteiro' },
  { value: 'custom', label: 'Horário personalizado' }
])

export const DEFAULT_STATE = 'RS'
export const DEFAULT_DEPARTURE_TIME = '06:50'
export const DEFAULT_UNLOAD_MINUTES = 15

export function createDefaultSettings() {
  return {
    key: 'app',
    driverName: '',
    company: 'Dinâmica Distribuidora de Alimentos',
    vehicle: 'Volkswagen Delivery',
    plate: '',
    departureAddress: 'Campo Bom, RS, Brasil',
    departureTime: DEFAULT_DEPARTURE_TIME,
    defaultReceivingPeriod: 'allday',
    defaultUnloadMinutes: DEFAULT_UNLOAD_MINUTES,
    windows: {
      morning: { ...DEFAULT_RECEIVING_WINDOWS.morning },
      afternoon: { ...DEFAULT_RECEIVING_WINDOWS.afternoon },
      allday: { ...DEFAULT_RECEIVING_WINDOWS.allday }
    },
    theme: 'light'
  }
}

export const STORAGE_KEYS = Object.freeze({
  theme: 'dinamico:theme'
})
