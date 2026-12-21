import { DEFAULT_RECEIVING_WINDOWS, DEFAULT_STATE } from '../constants/app'
import { parseLatitude, parseLongitude } from './address'
import { isValidDateOnly, isValidTime } from './dates'
import { resolveReceivingWindow } from './deliveryWindows'
import { normalizeCode, normalizeText, onlyDigits } from './text'

function hasValue(value) {
  return String(value ?? '').trim().length > 0
}

function validateCoordinates(values, errors) {
  const latitudeProvided = hasValue(values.latitude)
  const longitudeProvided = hasValue(values.longitude)

  if (latitudeProvided && parseLatitude(values.latitude) === null) {
    errors.latitude = 'Informe uma latitude válida entre -90 e 90.'
  }

  if (longitudeProvided && parseLongitude(values.longitude) === null) {
    errors.longitude = 'Informe uma longitude válida entre -180 e 180.'
  }

  if (latitudeProvided !== longitudeProvided) {
    errors.latitude = 'Preencha latitude e longitude juntas, ou deixe as duas vazias.'
    errors.longitude = 'Preencha latitude e longitude juntas, ou deixe as duas vazias.'
  }
}

function validateUnloadMinutes(value, errors, field = 'unloadMinutes') {
  const parsed = Number(value)

  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 240) {
    errors[field] = 'Informe um tempo entre 0 e 240 minutos.'
  }
}

function validateZip(value, errors) {
  if (!hasValue(value)) return

  const digits = onlyDigits(value)
  if (digits.length !== 8) {
    errors.zip = 'O CEP deve ter 8 dígitos.'
  }
}

function validateReceivingWindow(values, windows, errors) {
  const window = resolveReceivingWindow(values, windows)

  if (!window.valid) {
    if ((values.receivingPeriod ?? values.usualReceivingPeriod) === 'custom') {
      errors.customWindowStart = 'Informe um horário de início válido.'
      errors.customWindowEnd = 'O encerramento deve ser válido e posterior ao início.'
    } else {
      errors.receivingPeriod = 'A janela de recebimento configurada é inválida.'
    }
  }

  return window
}

export function validateLoad(values, { existingNumbers = [] } = {}) {
  const errors = {}
  const number = String(values?.number ?? '').trim()

  if (!number) {
    errors.number = 'Informe o número da carga.'
  } else if (number.length > 40) {
    errors.number = 'Use no máximo 40 caracteres.'
  } else if (
    existingNumbers.some((existing) => normalizeText(existing) === normalizeText(number))
  ) {
    errors.number = 'Já existe uma carga com este número.'
  }

  if (!hasValue(values?.driverName)) errors.driverName = 'Informe o nome do motorista.'
  if (!hasValue(values?.vehicle)) errors.vehicle = 'Informe o veículo.'
  if (!isValidDateOnly(values?.departureDate)) errors.departureDate = 'Informe uma data de saída válida.'
  if (!isValidTime(values?.departureTime)) errors.departureTime = 'Informe um horário de saída válido.'
  if (!hasValue(values?.originAddress)) errors.originAddress = 'Informe o endereço de origem.'

  validateUnloadMinutes(values?.defaultUnloadMinutes, errors, 'defaultUnloadMinutes')

  return errors
}

export function validateClient(values, windows = DEFAULT_RECEIVING_WINDOWS) {
  const errors = {}
  const state = String(values?.state ?? DEFAULT_STATE).trim()

  if (!hasValue(values?.name)) errors.name = 'Informe o nome do cliente.'
  if (hasValue(values?.internalCode) && String(values.internalCode).trim().length > 40) {
    errors.internalCode = 'Use no máximo 40 caracteres.'
  }

  if (!hasValue(values?.street)) errors.street = 'Informe a rua ou avenida.'
  if (!hasValue(values?.number)) errors.number = 'Informe o número.'
  if (!hasValue(values?.district)) errors.district = 'Informe o bairro.'
  if (!hasValue(values?.city)) errors.city = 'Informe a cidade.'
  if (!/^[A-Za-z]{2}$/.test(state)) errors.state = 'Informe a sigla do estado com 2 letras.'

  validateZip(values?.zip, errors)
  validateCoordinates(values ?? {}, errors)
  validateUnloadMinutes(values?.defaultUnloadMinutes, errors, 'defaultUnloadMinutes')
  validateReceivingWindow(
    {
      usualReceivingPeriod: values?.usualReceivingPeriod,
      customWindowStart: values?.customWindowStart,
      customWindowEnd: values?.customWindowEnd
    },
    windows,
    errors
  )

  return errors
}

export function validateDelivery(values, windows = DEFAULT_RECEIVING_WINDOWS) {
  const errors = {}
  const state = String(values?.state ?? DEFAULT_STATE).trim()
  const addressText = String(values?.addressText ?? '').trim()
  const hasStructuredAddress =
    hasValue(values?.street) &&
    hasValue(values?.number) &&
    hasValue(values?.district) &&
    hasValue(values?.city) &&
    /^[A-Za-z]{2}$/.test(state)

  if (!hasValue(values?.clientName)) errors.clientName = 'Informe o nome do cliente.'

  if (addressText) {
    if (addressText.length > 500) {
      errors.addressText = 'Use no máximo 500 caracteres no endereço.'
    }
  } else if (!hasStructuredAddress) {
    errors.addressText = 'Informe o endereço de entrega.'
    if (!hasValue(values?.street)) errors.street = 'Informe a rua ou avenida.'
    if (!hasValue(values?.number)) errors.number = 'Informe o número.'
    if (!hasValue(values?.district)) errors.district = 'Informe o bairro.'
    if (!hasValue(values?.city)) errors.city = 'Informe a cidade.'
    if (!/^[A-Za-z]{2}$/.test(state)) errors.state = 'Informe a sigla do estado com 2 letras.'
  }

  validateZip(values?.zip, errors)
  validateCoordinates(values ?? {}, errors)
  validateUnloadMinutes(values?.unloadMinutes, errors)
  validateReceivingWindow(values, windows, errors)

  if (hasValue(values?.notes) && String(values.notes).trim().length > 1000) {
    errors.notes = 'Use no máximo 1000 caracteres.'
  }

  return errors
}

export function hasValidationErrors(errors) {
  return Object.keys(errors).length > 0
}

export function normalizeClientCode(code) {
  return normalizeCode(code)
}
