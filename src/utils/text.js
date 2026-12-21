export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function normalizeCode(value) {
  return normalizeText(value).toUpperCase()
}

export function onlyDigits(value) {
  return String(value ?? '').replace(/\D/g, '')
}
