export const DELIVERY_STATUS = Object.freeze({
  PENDING: 'pending',
  DELIVERED: 'delivered',
  CLOSED: 'closed',
  SKIPPED: 'skipped',
  PARTIAL_RETURN: 'partial_return',
  FULL_RETURN: 'full_return'
})

export const DELIVERY_STATUS_META = Object.freeze({
  pending: { label: 'Pendente', tone: 'neutral' },
  delivered: { label: 'Feito', tone: 'success' },
  closed: { label: 'Cliente fechado', tone: 'warning' },
  skipped: { label: 'Pulada', tone: 'warning' },
  partial_return: { label: 'Devolução parcial', tone: 'warning' },
  full_return: { label: 'Devolução total', tone: 'danger' }
})

export const OCCURRENCE_REASONS = Object.freeze([
  'Avaria',
  'Produto a mais',
  'Vendedor digitou pedido errado',
  'Falta'
])

export const DELIVERY_STATUS_OPTIONS = Object.freeze(
  Object.entries(DELIVERY_STATUS_META).map(([value, meta]) => ({
    value,
    label: meta.label
  }))
)

export function isReturnStatus(status) {
  return status === DELIVERY_STATUS.PARTIAL_RETURN || status === DELIVERY_STATUS.FULL_RETURN
}

export function isFinalizedStatus(status) {
  return status === DELIVERY_STATUS.DELIVERED || isReturnStatus(status)
}

export function isRetryableStatus(status) {
  return status === DELIVERY_STATUS.PENDING || status === DELIVERY_STATUS.CLOSED
}

export function getStatusMeta(status) {
  return DELIVERY_STATUS_META[status] ?? DELIVERY_STATUS_META.pending
}
