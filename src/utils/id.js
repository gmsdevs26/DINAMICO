export function createId(prefix = 'id') {
  const generated =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

  return `${prefix}_${generated}`
}

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}
