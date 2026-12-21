export const OCR_AVAILABLE = false

export const OCR_FUTURE_FIELDS = Object.freeze([
  'DANFE individual',
  'Folha com múltiplos comprovantes',
  'Código interno do cliente',
  'Número da nota fiscal',
  'Nome do destinatário',
  'Endereço de entrega',
  'Bairro',
  'Cidade',
  'CEP',
  'Número da carga',
  'Observações de recebimento'
])

export function recognizeDocument() {
  throw new Error(
    'O reconhecimento de notas fiscais (OCR) será implementado em uma etapa futura. Nenhuma imagem é enviada para serviços externos nesta versão.'
  )
}
