import { describe, expect, it } from 'vitest'
import {
  formatWindow,
  isValidWindow,
  resolveReceivingWindow,
  sortByReceivingWindow,
  windowsOverlap
} from '../utils/deliveryWindows'
import { DEFAULT_RECEIVING_WINDOWS } from '../constants/app'

describe('deliveryWindows', () => {
  it('resolve as janelas padrão de manhã, tarde e dia inteiro', () => {
    expect(
      resolveReceivingWindow({ receivingPeriod: 'morning' }, DEFAULT_RECEIVING_WINDOWS)
    ).toEqual({ start: '08:00', end: '12:00', valid: true })

    expect(
      resolveReceivingWindow({ receivingPeriod: 'afternoon' }, DEFAULT_RECEIVING_WINDOWS)
    ).toEqual({ start: '13:00', end: '18:00', valid: true })

    expect(
      resolveReceivingWindow({ receivingPeriod: 'allday' }, DEFAULT_RECEIVING_WINDOWS)
    ).toEqual({ start: '08:00', end: '18:00', valid: true })
  })

  it('usa janelas personalizadas configuradas nas preferências', () => {
    const customWindows = {
      morning: { start: '07:00', end: '11:30' },
      afternoon: { start: '12:30', end: '17:30' },
      allday: { start: '07:00', end: '17:30' }
    }

    expect(
      resolveReceivingWindow({ receivingPeriod: 'morning' }, customWindows)
    ).toEqual({ start: '07:00', end: '11:30', valid: true })

    expect(
      resolveReceivingWindow({ receivingPeriod: 'afternoon' }, customWindows)
    ).toEqual({ start: '12:30', end: '17:30', valid: true })
  })

  it('resolve horário personalizado e rejeita intervalos inválidos', () => {
    expect(
      resolveReceivingWindow({
        receivingPeriod: 'custom',
        customWindowStart: '10:00',
        customWindowEnd: '11:30'
      })
    ).toEqual({ start: '10:00', end: '11:30', valid: true })

    expect(
      resolveReceivingWindow({
        receivingPeriod: 'custom',
        customWindowStart: '12:00',
        customWindowEnd: '11:00'
      }).valid
    ).toBe(false)

    expect(isValidWindow('25:00', '26:00')).toBe(false)
    expect(isValidWindow('08:00', '08:00')).toBe(false)
  })

  it('detecta sobreposição de horários sem contar apenas o limite exato', () => {
    expect(windowsOverlap('08:00', '12:00', '11:00', '14:00')).toBe(true)
    expect(windowsOverlap('08:00', '12:00', '13:00', '18:00')).toBe(false)
    expect(windowsOverlap('08:00', '12:00', '12:00', '14:00')).toBe(false)
    expect(windowsOverlap('08:00', '12:00', '07:00', '08:00')).toBe(false)
    expect(windowsOverlap('invalido', '12:00', '08:00', '18:00')).toBe(false)
  })

  it('formata janela e ordena entregas pelo início do recebimento', () => {
    expect(formatWindow('08:00', '12:00')).toBe('08:00 às 12:00')
    expect(formatWindow('', '')).toBe('Horário não informado')

    const sorted = sortByReceivingWindow([
      { id: 'tarde', windowStart: '13:00', windowEnd: '18:00', sequence: 1 },
      { id: 'manha-b', windowStart: '08:00', windowEnd: '12:00', sequence: 3 },
      { id: 'manha-a', windowStart: '08:00', windowEnd: '12:00', sequence: 2 }
    ])

    expect(sorted.map((delivery) => delivery.id)).toEqual(['manha-a', 'manha-b', 'tarde'])
  })
})
