export function normalizeInvoiceNumber(value) {
  const normalized = String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')

  return normalized.replace(/^0+(?=\d)/, '')
}

export function normalizeInvoiceSeries(value) {
  return String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
}

export function buildInvoiceKey(number, series) {
  const normalizedNumber = normalizeInvoiceNumber(number)
  if (!normalizedNumber) return ''

  return `${normalizedNumber}::${normalizeInvoiceSeries(series)}`
}

export function findDuplicateInvoices(deliveries = [], candidate = {}, excludeId = null) {
  const key = buildInvoiceKey(candidate.invoiceNumber, candidate.invoiceSeries)
  if (!key) return []

  return deliveries.filter((delivery) => {
    if (!delivery || delivery.id === excludeId) return false
    return buildInvoiceKey(delivery.invoiceNumber, delivery.invoiceSeries) === key
  })
}
