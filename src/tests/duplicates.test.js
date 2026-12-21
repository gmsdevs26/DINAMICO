import { describe, expect, it } from 'vitest'
import {
  buildInvoiceKey,
  findDuplicateInvoices,
  normalizeInvoiceNumber,
  normalizeInvoiceSeries
} from '../utils/duplicates'

describe('detecção de notas duplicadas', () => {
  it('normaliza número e série da nota', () => {
    expect(normalizeInvoiceNumber(' 000123 ')).toBe('123')
    expect(normalizeInvoiceNumber('demo-0001')).toBe('DEMO-0001')
    expect(normalizeInvoiceNumber('0000')).toBe('0')
    expect(normalizeInvoiceSeries(' d ')).toBe('D')
  })

  it('monta chave de nota apenas quando há número', () => {
    expect(buildInvoiceKey('000123', '1')).toBe('123::1')
    expect(buildInvoiceKey('', '1')).toBe('')
    expect(buildInvoiceKey('   ', '')).toBe('')
  })

  it('identifica duplicidade por número e série, ignorando zeros à esquerda', () => {
    const deliveries = [
      { id: 'a', invoiceNumber: '000123', invoiceSeries: '1', clientName: 'Cliente A' },
      { id: 'b', invoiceNumber: '123', invoiceSeries: '1', clientName: 'Cliente B' },
      { id: 'c', invoiceNumber: '123', invoiceSeries: '2', clientName: 'Cliente C' }
    ]

    const matches = findDuplicateInvoices(deliveries, {
      invoiceNumber: ' 000123 ',
      invoiceSeries: ' d '
    })

    expect(matches).toHaveLength(0)

    const matchesSeries = findDuplicateInvoices(deliveries, {
      invoiceNumber: '000123',
      invoiceSeries: '1'
    })

    expect(matchesSeries.map((delivery) => delivery.id)).toEqual(['a', 'b'])
  })

  it('não considera a própria entrega ao editar e retorna vazio sem número', () => {
    const deliveries = [
      { id: 'a', invoiceNumber: '000123', invoiceSeries: '1' },
      { id: 'b', invoiceNumber: '999', invoiceSeries: '1' }
    ]

    expect(
      findDuplicateInvoices(deliveries, { invoiceNumber: '123', invoiceSeries: '1' }, 'a')
    ).toEqual([])

    expect(findDuplicateInvoices(deliveries, { invoiceNumber: '', invoiceSeries: '1' })).toEqual(
      []
    )
  })
})
