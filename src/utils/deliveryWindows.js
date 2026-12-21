import { DEFAULT_RECEIVING_WINDOWS, RECEIVING_PERIODS } from '../constants/app'
import { isValidTime, timeToMinutes } from './dates'

export { RECEIVING_PERIODS }

export function getReceivingPeriodLabel(period) {
  return RECEIVING_PERIODS.find((item) => item.value === period)?.label ?? 'Dia inteiro'
}

export function resolveReceivingWindow(values, windows = DEFAULT_RECEIVING_WINDOWS) {
  const period = values?.receivingPeriod ?? values?.usualReceivingPeriod ?? 'allday'

  if (period === 'custom') {
    const start = values?.customWindowStart ?? values?.windowStart ?? ''
    const end = values?.customWindowEnd ?? values?.windowEnd ?? ''
    return { start, end, valid: isValidWindow(start, end) }
  }

  const configured = windows?.[period] ?? windows?.allday ?? DEFAULT_RECEIVING_WINDOWS.allday
  const start = configured?.start ?? ''
  const end = configured?.end ?? ''

  return { start, end, valid: isValidWindow(start, end) }
}

export function isValidWindow(start, end) {
  const startMinutes = timeToMinutes(start)
  const endMinutes = timeToMinutes(end)

  return startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
}

export function windowsOverlap(firstStart, firstEnd, secondStart, secondEnd) {
  const aStart = timeToMinutes(firstStart)
  const aEnd = timeToMinutes(firstEnd)
  const bStart = timeToMinutes(secondStart)
  const bEnd = timeToMinutes(secondEnd)

  if (aStart === null || aEnd === null || bStart === null || bEnd === null) return false

  return aStart < bEnd && bStart < aEnd
}

export function formatWindow(start, end) {
  if (!start || !end) return 'Horário não informado'
  return `${start} às ${end}`
}

export function getDeliveryWindow(delivery) {
  return {
    start: delivery?.windowStart ?? '',
    end: delivery?.windowEnd ?? ''
  }
}

export function sortByReceivingWindow(deliveries = []) {
  return [...deliveries].sort((first, second) => {
    const firstStart = timeToMinutes(first.windowStart) ?? Number.MAX_SAFE_INTEGER
    const secondStart = timeToMinutes(second.windowStart) ?? Number.MAX_SAFE_INTEGER

    if (firstStart !== secondStart) return firstStart - secondStart

    return (first.sequence ?? 0) - (second.sequence ?? 0)
  })
}
