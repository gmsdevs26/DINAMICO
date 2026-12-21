import { describe, expect, it } from 'vitest'
import { DEFAULT_RECEIVING_WINDOWS } from '../constants/app'
import { validateClient, validateDelivery, validateLoad } from '../utils/validation'

const validLoad = {
  number: '2026-001',
  driverName: 'João da Silva',
  vehicle: 'Volkswagen Delivery',
  plate: 'ABC1D23',
  departureDate: '2026-12-19',
  departureTime: '06:50',
  originAddress: 'Campo Bom, RS, Brasil',
  defaultUnloadMinutes: 15
}

const validDelivery = {
  internalCode: 'C001',
  clientName: 'Mercado Exemplo',
  invoiceNumber: '000123',
  invoiceSeries: '1',
  street: 'Rua das Palmeiras',
  number: '120',
  complement: '',
  district: 'Centro',
  city: 'Campo Bom',
  state: 'RS',
  zip: '93700-000',
  latitude: '',
  longitude: '',
  notes: '',
  unloadMinutes: 15,
  receivingPeriod: 'morning',
  customWindowStart: '',
  customWindowEnd: ''
}

const validClient = {
  internalCode: 'C001',
  name: 'Mercado Exemplo',
  street: 'Rua das Palmeiras',
  number: '120',
  complement: '',
  district: 'Centro',
  city: 'Campo Bom',
  state: 'RS',
  zip: '93700-000',
  latitude: '',
  longitude: '',
  usualReceivingPeriod: 'morning',
  customWindowStart: '',
  customWindowEnd: '',
  defaultUnloadMinutes: 15
}

describe('validação de carga', () => {
  it('aceita uma carga válida', () => {
    expect(validateLoad(validLoad)).toEqual({})
  })

  it('exige campos obrigatórios e formatos válidos', () => {
    const errors = validateLoad({
      number: '',
      driverName: '',
      vehicle: '',
      departureDate: '31/12/2026',
      departureTime: '99:99',
      originAddress: '',
      defaultUnloadMinutes: 500
    })

    expect(errors.number).toBeTruthy()
    expect(errors.driverName).toBeTruthy()
    expect(errors.vehicle).toBeTruthy()
    expect(errors.departureDate).toBeTruthy()
    expect(errors.departureTime).toBeTruthy()
    expect(errors.originAddress).toBeTruthy()
    expect(errors.defaultUnloadMinutes).toBeTruthy()
  })

  it('impede número de carga repetido', () => {
    const errors = validateLoad(validLoad, { existingNumbers: ['2026-001'] })

    expect(errors.number).toMatch(/já existe/i)
  })
})

describe('validação de entrega', () => {
  it('aceita entrega válida com janela de manhã', () => {
    expect(validateDelivery(validDelivery, DEFAULT_RECEIVING_WINDOWS)).toEqual({})
  })

  it('exige nome e endereço estruturado quando não há endereço em texto livre', () => {
    const errors = validateDelivery(
      {
        ...validDelivery,
        clientName: '',
        invoiceNumber: '',
        street: '',
        number: '',
        district: '',
        city: '',
        state: 'R'
      },
      DEFAULT_RECEIVING_WINDOWS
    )

    expect(errors.clientName).toBeTruthy()
    expect(errors.addressText).toBeTruthy()
    expect(errors.street).toBeTruthy()
    expect(errors.number).toBeTruthy()
    expect(errors.district).toBeTruthy()
    expect(errors.city).toBeTruthy()
    expect(errors.state).toBeTruthy()
    expect(errors.invoiceNumber).toBeUndefined()
  })

  it('aceita entrega simplificada com nome e endereço em texto livre, sem nota fiscal', () => {
    const errors = validateDelivery(
      {
        clientName: 'Mercado Exemplo',
        addressText: 'Rua das Palmeiras, 120 - Centro, Campo Bom - RS',
        invoiceNumber: '',
        unloadMinutes: 15,
        receivingPeriod: 'allday'
      },
      DEFAULT_RECEIVING_WINDOWS
    )

    expect(errors).toEqual({})
  })

  it('exige endereço em texto livre e limita o tamanho do texto', () => {
    const emptyErrors = validateDelivery(
      {
        clientName: 'Mercado Exemplo',
        addressText: '   ',
        unloadMinutes: 15,
        receivingPeriod: 'allday'
      },
      DEFAULT_RECEIVING_WINDOWS
    )
    const longErrors = validateDelivery(
      {
        clientName: 'Mercado Exemplo',
        addressText: 'x'.repeat(501),
        unloadMinutes: 15,
        receivingPeriod: 'allday'
      },
      DEFAULT_RECEIVING_WINDOWS
    )

    expect(emptyErrors.addressText).toBeTruthy()
    expect(emptyErrors.invoiceNumber).toBeUndefined()
    expect(longErrors.addressText).toMatch(/500/)
  })

  it('valida coordenadas, CEP e tempo de descarga', () => {
    const errors = validateDelivery(
      {
        ...validDelivery,
        latitude: '-29.6783',
        longitude: '',
        zip: '123',
        unloadMinutes: -5
      },
      DEFAULT_RECEIVING_WINDOWS
    )

    expect(errors.latitude).toBeTruthy()
    expect(errors.longitude).toBeTruthy()
    expect(errors.zip).toBeTruthy()
    expect(errors.unloadMinutes).toBeTruthy()
  })

  it('valida horário personalizado', () => {
    const errors = validateDelivery(
      {
        ...validDelivery,
        receivingPeriod: 'custom',
        customWindowStart: '15:00',
        customWindowEnd: '14:00'
      },
      DEFAULT_RECEIVING_WINDOWS
    )

    expect(errors.customWindowStart).toBeTruthy()
    expect(errors.customWindowEnd).toBeTruthy()
  })
})

describe('validação de cliente', () => {
  it('aceita cliente válido', () => {
    expect(validateClient(validClient, DEFAULT_RECEIVING_WINDOWS)).toEqual({})
  })

  it('exige nome, endereço e estado com duas letras', () => {
    const errors = validateClient(
      {
        ...validClient,
        name: '',
        street: '',
        number: '',
        district: '',
        city: '',
        state: 'Rio Grande do Sul'
      },
      DEFAULT_RECEIVING_WINDOWS
    )

    expect(errors.name).toBeTruthy()
    expect(errors.street).toBeTruthy()
    expect(errors.number).toBeTruthy()
    expect(errors.district).toBeTruthy()
    expect(errors.city).toBeTruthy()
    expect(errors.state).toBeTruthy()
  })
})
