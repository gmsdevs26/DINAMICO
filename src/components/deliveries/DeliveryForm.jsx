import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { MapPin, Save, Trash2, UserCheck } from 'lucide-react'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import Field from '../ui/Field'
import { Input, Textarea } from '../ui/FormControls'
import Modal from '../ui/Modal'
import { useToast } from '../ui/ToastProvider'
import { useSettings } from '../../hooks/useSettings'
import { listClients } from '../../repositories/clientsRepository'
import { listAllDeliveries } from '../../repositories/deliveriesRepository'
import { formatAddressFull, hasAddressData } from '../../utils/address'
import { resolveReceivingWindow } from '../../utils/deliveryWindows'
import { normalizeText } from '../../utils/text'
import { hasValidationErrors, validateDelivery } from '../../utils/validation'

function clientNotes(client) {
  return [
    client?.notes,
    client?.accessInstructions,
    client?.truckRestrictions ? `Restrição de veículo: ${client.truckRestrictions}` : ''
  ]
    .filter((item) => String(item ?? '').trim())
    .join(' ')
}

function recordAddress(record) {
  if (!record) return ''

  const addressText = String(record.addressText ?? '').trim()
  if (addressText) return addressText

  return hasAddressData(record) ? formatAddressFull(record) : ''
}

function buildBase(delivery, initialClient, settings) {
  const fallback = settings.windows?.allday ?? { start: '08:00', end: '18:00' }

  if (delivery) {
    const receivingPeriod = delivery.receivingPeriod ?? settings.defaultReceivingPeriod ?? 'allday'

    return {
      clientId: delivery.clientId ?? '',
      internalCode: delivery.internalCode ?? '',
      invoiceNumber: delivery.invoiceNumber ?? '',
      invoiceSeries: delivery.invoiceSeries ?? '',
      notes: delivery.notes ?? '',
      unloadMinutes: delivery.unloadMinutes ?? settings.defaultUnloadMinutes ?? 15,
      receivingPeriod,
      customWindowStart:
        receivingPeriod === 'custom' ? delivery.windowStart ?? fallback.start : fallback.start,
      customWindowEnd:
        receivingPeriod === 'custom' ? delivery.windowEnd ?? fallback.end : fallback.end
    }
  }

  if (initialClient) {
    return {
      clientId: initialClient.id ?? '',
      internalCode: initialClient.internalCode ?? '',
      invoiceNumber: '',
      invoiceSeries: '',
      notes: clientNotes(initialClient),
      unloadMinutes: initialClient.defaultUnloadMinutes ?? settings.defaultUnloadMinutes ?? 15,
      receivingPeriod:
        initialClient.usualReceivingPeriod ?? settings.defaultReceivingPeriod ?? 'allday',
      customWindowStart: initialClient.customWindowStart ?? '',
      customWindowEnd: initialClient.customWindowEnd ?? ''
    }
  }

  return {
    clientId: '',
    internalCode: '',
    invoiceNumber: '',
    invoiceSeries: '',
    notes: '',
    unloadMinutes: settings.defaultUnloadMinutes ?? 15,
    receivingPeriod: settings.defaultReceivingPeriod ?? 'allday',
    customWindowStart: fallback.start,
    customWindowEnd: fallback.end
  }
}

function findClientByName(clients, value) {
  const normalized = normalizeText(value)
  if (!normalized) return null

  return (clients ?? []).find((client) => normalizeText(client.name) === normalized) ?? null
}

function findUniquePair(index, value) {
  const normalized = normalizeText(value)
  if (!normalized) return null

  const matches = index.get(normalized)
  return matches?.length === 1 ? matches[0] : null
}

function SuggestionList({ id, suggestions, onSelect, onFocus, onBlur }) {
  if (!suggestions.length) return null

  return (
    <div
      id={id}
      role="listbox"
      aria-label="Sugestões salvas"
      onFocus={onFocus}
      onBlur={onBlur}
      className="mt-2 space-y-1 rounded-xl border border-line bg-surface p-1.5 shadow-sm"
    >
      {suggestions.map((pair) => (
        <button
          key={pair.key}
          type="button"
          role="option"
          aria-selected="false"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onSelect(pair)}
          className="flex min-h-12 w-full flex-col items-start justify-center rounded-lg px-3 py-2 text-left transition-colors hover:bg-surface-muted active:bg-surface-muted"
        >
          <span className="text-sm font-semibold text-ink">{pair.clientName}</span>
          <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">
            {pair.addressText}
          </span>
        </button>
      ))}
    </div>
  )
}

export default function DeliveryForm({
  open,
  onClose,
  onSave,
  onDelete,
  delivery = null,
  initialClient = null,
  existingDeliveries,
  continuous = false
}) {
  const { settings } = useSettings()
  const toast = useToast()
  const formId = useId()
  const clients = useLiveQuery(() => listClients(), [])
  const savedDeliveries = useLiveQuery(
    () => (open ? listAllDeliveries() : []),
    [open]
  )
  const autoFilledAddress = useRef('')
  const autoFilledName = useRef('')
  const suggestionBlurTimer = useRef(null)
  const nameInputRef = useRef(null)
  const isEditing = Boolean(delivery)
  const [form, setForm] = useState({ clientName: '', addressText: '' })
  const [base, setBase] = useState(() => buildBase(null, null, settings))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [activeSuggestionField, setActiveSuggestionField] = useState(null)

  useEffect(() => {
    if (!open) return

    const source = delivery ?? initialClient
    const initialAddress = recordAddress(source)

    window.clearTimeout(suggestionBlurTimer.current)
    suggestionBlurTimer.current = null
    setForm({
      clientName: delivery?.clientName ?? initialClient?.name ?? '',
      addressText: initialAddress
    })
    setBase(buildBase(delivery, initialClient, settings))
    setErrors({})
    setDeleteOpen(false)
    setActiveSuggestionField(null)
    autoFilledAddress.current = initialClient && !delivery ? initialAddress : ''
    autoFilledName.current = ''
  }, [open, delivery?.id, initialClient?.id])

  useEffect(() => {
    return () => window.clearTimeout(suggestionBlurTimer.current)
  }, [])

  const includeDemo = Boolean(delivery?.isDemo || initialClient?.isDemo)
  const clientOptions = useMemo(
    () => (clients ?? []).filter((client) => Boolean(client.isDemo) === includeDemo),
    [clients, includeDemo]
  )
  const suggestionData = useMemo(() => {
    const pairs = []
    const seen = new Map()

    const addPair = (name, address, client = null) => {
      const clientName = String(name ?? '').trim()
      const addressText = String(address ?? '').trim()
      if (!clientName || !addressText) return

      const key = `${normalizeText(clientName)}|${normalizeText(addressText)}`
      const existing = seen.get(key)

      if (existing) {
        if (client && !existing.client) existing.client = client
        return
      }

      const pair = { key, clientName, addressText, client }
      seen.set(key, pair)
      pairs.push(pair)
    }

    const drafts = [...(existingDeliveries ?? [])]
      .filter((item) => Boolean(item.isDemo) === includeDemo)
      .reverse()

    for (const item of drafts) {
      addPair(item.clientName, recordAddress(item))
    }

    const saved = [...(savedDeliveries ?? [])]
      .filter((item) => Boolean(item.isDemo) === includeDemo)
      .sort((first, second) =>
        String(second.updatedAt ?? second.createdAt ?? '').localeCompare(
          String(first.updatedAt ?? first.createdAt ?? '')
        )
      )

    for (const item of saved) {
      addPair(item.clientName, recordAddress(item))
    }

    for (const client of clientOptions) {
      addPair(client.name, recordAddress(client), client)
    }

    const byName = new Map()
    const byAddress = new Map()

    for (const pair of pairs) {
      const nameKey = normalizeText(pair.clientName)
      const addressKey = normalizeText(pair.addressText)

      if (!byName.has(nameKey)) byName.set(nameKey, [])
      byName.get(nameKey).push(pair)
      if (!byAddress.has(addressKey)) byAddress.set(addressKey, [])
      byAddress.get(addressKey).push(pair)
    }

    return { pairs, byName, byAddress }
  }, [clientOptions, existingDeliveries, includeDemo, savedDeliveries])

  const suggestionQuery =
    activeSuggestionField === 'name'
      ? form.clientName
      : activeSuggestionField === 'address'
        ? form.addressText
        : ''
  const visibleSuggestions = useMemo(() => {
    if (!activeSuggestionField) return []

    const normalized = normalizeText(suggestionQuery)
    if (!normalized) return []

    const field = activeSuggestionField === 'name' ? 'clientName' : 'addressText'

    return suggestionData.pairs
      .filter((pair) => normalizeText(pair[field]).includes(normalized))
      .slice(0, 6)
  }, [activeSuggestionField, suggestionData, suggestionQuery])

  const resolvedWindow = resolveReceivingWindow(base, settings.windows)

  function clearSuggestionBlurTimer() {
    window.clearTimeout(suggestionBlurTimer.current)
    suggestionBlurTimer.current = null
  }

  function handleSuggestionFocus(field) {
    clearSuggestionBlurTimer()
    setActiveSuggestionField(field)
  }

  function scheduleSuggestionClose() {
    clearSuggestionBlurTimer()
    suggestionBlurTimer.current = window.setTimeout(() => {
      setActiveSuggestionField(null)
      suggestionBlurTimer.current = null
    }, 150)
  }

  function clearError(field) {
    setErrors((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function applyBaseForClient(client) {
    if (isEditing) return
    setBase(buildBase(null, client, settings))
  }

  function handleClientNameChange(value) {
    clearSuggestionBlurTimer()
    setActiveSuggestionField('name')

    const client = findClientByName(clientOptions, value)
    const exactPair = findUniquePair(suggestionData.byName, value)
    const suggestedAddress = exactPair?.addressText ?? ''

    autoFilledName.current = ''
    applyBaseForClient(exactPair?.client ?? client)

    setForm((current) => {
      const canAutoFill =
        Boolean(suggestedAddress) &&
        (!current.addressText.trim() || current.addressText === autoFilledAddress.current)

      if (canAutoFill) autoFilledAddress.current = suggestedAddress

      return {
        ...current,
        clientName: value,
        addressText: canAutoFill ? suggestedAddress : current.addressText
      }
    })
    clearError('clientName')
    if (suggestedAddress) clearError('addressText')
  }

  function handleAddressChange(value) {
    clearSuggestionBlurTimer()
    setActiveSuggestionField('address')

    const exactPair = findUniquePair(suggestionData.byAddress, value)
    const canAutoFillName =
      Boolean(exactPair) &&
      (!form.clientName.trim() || form.clientName === autoFilledName.current)

    if (canAutoFillName) {
      autoFilledName.current = exactPair.clientName
      applyBaseForClient(
        exactPair.client ?? findClientByName(clientOptions, exactPair.clientName)
      )
      setForm((current) => ({
        ...current,
        addressText: value,
        clientName: exactPair.clientName
      }))
      clearError('clientName')
    } else {
      setForm((current) => ({ ...current, addressText: value }))
    }

    clearError('addressText')
  }

  function handleSelectSuggestion(pair) {
    clearSuggestionBlurTimer()
    autoFilledName.current = pair.clientName
    autoFilledAddress.current = pair.addressText
    setForm({ clientName: pair.clientName, addressText: pair.addressText })
    setActiveSuggestionField(null)
    applyBaseForClient(pair.client ?? findClientByName(clientOptions, pair.clientName))
    clearError('clientName')
    clearError('addressText')
  }

  function buildPayload() {
    const addressText = form.addressText.trim()
    const preserveStructuredAddress =
      Boolean(delivery) &&
      !String(delivery.addressText ?? '').trim() &&
      hasAddressData(delivery) &&
      addressText === recordAddress(delivery).trim()

    return {
      internalCode: base.internalCode ?? '',
      clientId: base.clientId || null,
      clientName: form.clientName.trim(),
      addressText,
      invoiceNumber: base.invoiceNumber ?? '',
      invoiceSeries: base.invoiceSeries ?? '',
      street: preserveStructuredAddress ? delivery.street ?? '' : '',
      number: preserveStructuredAddress ? delivery.number ?? '' : '',
      complement: preserveStructuredAddress ? delivery.complement ?? '' : '',
      district: preserveStructuredAddress ? delivery.district ?? '' : '',
      city: preserveStructuredAddress ? delivery.city ?? '' : '',
      state: preserveStructuredAddress ? delivery.state ?? '' : '',
      zip: preserveStructuredAddress ? delivery.zip ?? '' : '',
      latitude: preserveStructuredAddress ? delivery.latitude ?? '' : '',
      longitude: preserveStructuredAddress ? delivery.longitude ?? '' : '',
      notes: base.notes ?? '',
      unloadMinutes: Number(base.unloadMinutes),
      receivingPeriod: base.receivingPeriod,
      windowStart: resolvedWindow.start,
      windowEnd: resolvedWindow.end
    }
  }

  function resetForNextDelivery() {
    clearSuggestionBlurTimer()
    setForm({ clientName: '', addressText: '' })
    setBase(buildBase(null, null, settings))
    setErrors({})
    setActiveSuggestionField(null)
    autoFilledAddress.current = ''
    autoFilledName.current = ''
    window.setTimeout(() => nameInputRef.current?.focus(), 0)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationErrors = validateDelivery({ ...base, ...form }, settings.windows)

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors)
      toast.error('Revise os campos destacados antes de salvar a entrega.')
      return
    }

    setSaving(true)

    try {
      await onSave(buildPayload(), delivery)

      if (continuous && !isEditing) {
        resetForNextDelivery()
      } else {
        onClose()
      }
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível salvar a entrega.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!onDelete || !delivery) return

    setDeleting(true)

    try {
      await onDelete(delivery)
      onClose()
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível excluir a entrega.')
    } finally {
      setDeleting(false)
      setDeleteOpen(false)
    }
  }

  const modalBusy = saving || deleting || deleteOpen
  const handleModalClose = () => {
    if (modalBusy) return
    onClose()
  }

  return (
    <>
      <Modal
        open={open}
        onClose={handleModalClose}
        title={isEditing ? 'Editar entrega' : 'Adicionar entrega'}
        description={
          isEditing
            ? 'Atualize o nome do cliente e o endereço.'
            : continuous
              ? 'Informe o nome do cliente e o endereço. A janela permanece aberta para adicionar as próximas entregas.'
              : 'Informe o nome do cliente e o endereço da entrega.'
        }
        size="md"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {isEditing && onDelete ? (
              <Button
                variant="dangerSoft"
                icon={Trash2}
                onClick={() => setDeleteOpen(true)}
                disabled={saving}
              >
                Excluir entrega
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={handleModalClose}
                disabled={saving || deleting}
              >
                {continuous && !isEditing ? 'Concluir cadastro' : 'Cancelar'}
              </Button>
              <Button type="submit" form={formId} loading={saving} icon={Save}>
                {isEditing
                  ? 'Salvar alterações'
                  : continuous
                    ? 'Adicionar e próximo'
                    : 'Adicionar entrega'}
              </Button>
            </div>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-6" noValidate>
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <UserCheck size={18} className="text-brand-green" aria-hidden="true" />
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink">Cliente</h3>
            </div>

            <Field
              label="Nome do cliente"
              htmlFor={`${formId}-name`}
              error={errors.clientName}
              required
              hint="Digite para ver sugestões salvas ou informe um novo cliente."
            >
              <Input
                ref={nameInputRef}
                id={`${formId}-name`}
                value={form.clientName}
                onChange={(event) => handleClientNameChange(event.target.value)}
                onFocus={() => handleSuggestionFocus('name')}
                onBlur={scheduleSuggestionClose}
                invalid={Boolean(errors.clientName)}
                placeholder="Nome do cliente"
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={
                  activeSuggestionField === 'name' && visibleSuggestions.length > 0
                }
                aria-controls={`${formId}-name-suggestions`}
                autoFocus
              />
              <SuggestionList
                id={`${formId}-name-suggestions`}
                suggestions={
                  activeSuggestionField === 'name' ? visibleSuggestions : []
                }
                onSelect={handleSelectSuggestion}
                onFocus={clearSuggestionBlurTimer}
                onBlur={scheduleSuggestionClose}
              />
            </Field>
          </section>

          <section className="space-y-4 border-t border-line pt-6">
            <div className="flex items-center gap-2">
              <MapPin size={18} className="text-brand-green" aria-hidden="true" />
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink">
                Endereço de entrega
              </h3>
            </div>

            <Field
              label="Endereço"
              htmlFor={`${formId}-address`}
              error={errors.addressText}
              required
              hint="Endereço completo em texto livre. Escolha uma sugestão para preencher os dois campos."
            >
              <Textarea
                id={`${formId}-address`}
                value={form.addressText}
                onChange={(event) => handleAddressChange(event.target.value)}
                onFocus={() => handleSuggestionFocus('address')}
                onBlur={scheduleSuggestionClose}
                invalid={Boolean(errors.addressText)}
                rows={3}
                placeholder="Ex.: Rua das Palmeiras, 120 - Centro, Campo Bom - RS"
                autoComplete="street-address"
                aria-autocomplete="list"
                aria-controls={`${formId}-address-suggestions`}
              />
              <SuggestionList
                id={`${formId}-address-suggestions`}
                suggestions={
                  activeSuggestionField === 'address' ? visibleSuggestions : []
                }
                onSelect={handleSelectSuggestion}
                onFocus={clearSuggestionBlurTimer}
                onBlur={scheduleSuggestionClose}
              />
            </Field>
          </section>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Excluir esta entrega?"
        description="A entrega será removida da carga. Esta ação não pode ser desfeita."
        confirmLabel="Excluir entrega"
        tone="danger"
        loading={deleting}
      />
    </>
  )
}
