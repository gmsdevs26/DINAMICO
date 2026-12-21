import { useEffect, useId, useState } from 'react'
import { Clock, MapPin, Save, Trash2, Truck, User } from 'lucide-react'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import Field from '../ui/Field'
import { Input, Select, Textarea } from '../ui/FormControls'
import Modal from '../ui/Modal'
import { useToast } from '../ui/ToastProvider'
import { DEFAULT_STATE, RECEIVING_PERIODS } from '../../constants/app'
import { useSettings } from '../../hooks/useSettings'
import { isInternalCodeTaken } from '../../repositories/clientsRepository'
import { parseLatitude, parseLongitude } from '../../utils/address'
import {
  formatWindow,
  getReceivingPeriodLabel,
  resolveReceivingWindow
} from '../../utils/deliveryWindows'
import { hasValidationErrors, validateClient } from '../../utils/validation'

function buildForm(client, settings) {
  return {
    internalCode: client?.internalCode ?? '',
    name: client?.name ?? '',
    street: client?.street ?? '',
    number: client?.number ?? '',
    complement: client?.complement ?? '',
    district: client?.district ?? '',
    city: client?.city ?? '',
    state: client?.state ?? DEFAULT_STATE,
    zip: client?.zip ?? '',
    latitude: client?.latitude ?? '',
    longitude: client?.longitude ?? '',
    usualReceivingPeriod:
      client?.usualReceivingPeriod ?? settings.defaultReceivingPeriod ?? 'allday',
    customWindowStart:
      client?.usualReceivingPeriod === 'custom'
        ? client?.customWindowStart ?? settings.windows?.allday?.start ?? '08:00'
        : settings.windows?.allday?.start ?? '08:00',
    customWindowEnd:
      client?.usualReceivingPeriod === 'custom'
        ? client?.customWindowEnd ?? settings.windows?.allday?.end ?? '18:00'
        : settings.windows?.allday?.end ?? '18:00',
    defaultUnloadMinutes: client?.defaultUnloadMinutes ?? settings.defaultUnloadMinutes ?? 15,
    accessInstructions: client?.accessInstructions ?? '',
    truckRestrictions: client?.truckRestrictions ?? '',
    notes: client?.notes ?? ''
  }
}

export default function ClientForm({ open, onClose, onSave, onDelete, client = null }) {
  const { settings } = useSettings()
  const toast = useToast()
  const formId = useId()
  const isEditing = Boolean(client)
  const [form, setForm] = useState(() => buildForm(null, settings))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    if (!open) return

    setForm(buildForm(client, settings))
    setErrors({})
    setDeleteOpen(false)
  }, [open, client?.id])

  const resolvedWindow = resolveReceivingWindow(
    {
      receivingPeriod: form.usualReceivingPeriod,
      customWindowStart: form.customWindowStart,
      customWindowEnd: form.customWindowEnd
    },
    settings.windows
  )

  function clearError(field) {
    setErrors((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    clearError(field)
  }

  function handlePeriodChange(value) {
    setForm((current) => {
      const next = { ...current, usualReceivingPeriod: value }

      if (
        value === 'custom' &&
        (!String(current.customWindowStart).trim() || !String(current.customWindowEnd).trim())
      ) {
        next.customWindowStart = settings.windows?.allday?.start ?? '08:00'
        next.customWindowEnd = settings.windows?.allday?.end ?? '18:00'
      }

      return next
    })

    clearError('customWindowStart')
    clearError('customWindowEnd')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationErrors = validateClient(form, settings.windows)

    if (form.internalCode.trim()) {
      try {
        const taken = await isInternalCodeTaken(form.internalCode, client?.id ?? null)
        if (taken) {
          validationErrors.internalCode = 'Já existe um cliente com este código interno.'
        }
      } catch {
        toast.error('Não foi possível verificar o código interno agora.')
        return
      }
    }

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors)
      toast.error('Revise os campos destacados antes de salvar o cliente.')
      return
    }

    const latitude = String(form.latitude ?? '').trim()
    const longitude = String(form.longitude ?? '').trim()

    setSaving(true)

    try {
      await onSave(
        {
          internalCode: form.internalCode.trim(),
          name: form.name.trim(),
          street: form.street.trim(),
          number: form.number.trim(),
          complement: form.complement.trim(),
          district: form.district.trim(),
          city: form.city.trim(),
          state: form.state.trim().toUpperCase(),
          zip: form.zip.trim(),
          latitude: latitude ? parseLatitude(latitude) : '',
          longitude: longitude ? parseLongitude(longitude) : '',
          usualReceivingPeriod: form.usualReceivingPeriod,
          customWindowStart:
            form.usualReceivingPeriod === 'custom' ? form.customWindowStart : '',
          customWindowEnd: form.usualReceivingPeriod === 'custom' ? form.customWindowEnd : '',
          defaultUnloadMinutes: Number(form.defaultUnloadMinutes),
          accessInstructions: form.accessInstructions.trim(),
          truckRestrictions: form.truckRestrictions.trim(),
          notes: form.notes.trim()
        },
        client
      )
      onClose()
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível salvar o cliente.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!onDelete || !client) return

    setDeleting(true)

    try {
      await onDelete(client)
      onClose()
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível excluir o cliente.')
    } finally {
      setDeleting(false)
      setDeleteOpen(false)
    }
  }

  const handleModalClose = () => {
    if (saving || deleting || deleteOpen) return
    onClose()
  }

  return (
    <>
      <Modal
        open={open}
        onClose={handleModalClose}
        title={isEditing ? 'Editar cliente' : 'Novo cliente'}
        description="O cadastro permanente agiliza o preenchimento das próximas entregas."
        size="lg"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {isEditing && onDelete ? (
              <Button
                variant="dangerSoft"
                icon={Trash2}
                onClick={() => setDeleteOpen(true)}
                disabled={saving}
              >
                Excluir cliente
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={handleModalClose} disabled={saving}>
                Cancelar
              </Button>
              <Button type="submit" form={formId} loading={saving} icon={Save}>
                {isEditing ? 'Salvar alterações' : 'Cadastrar cliente'}
              </Button>
            </div>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-7" noValidate>
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <User size={18} className="text-brand-green" />
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink">
                Identificação
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Código interno"
                htmlFor={`${formId}-code`}
                error={errors.internalCode}
                hint="Usado para preencher a entrega automaticamente."
              >
                <Input
                  id={`${formId}-code`}
                  value={form.internalCode}
                  onChange={(event) => updateField('internalCode', event.target.value)}
                  invalid={Boolean(errors.internalCode)}
                  placeholder="Ex.: C001"
                  autoComplete="off"
                />
              </Field>

              <Field
                label="Nome do cliente"
                htmlFor={`${formId}-name`}
                error={errors.name}
                required
              >
                <Input
                  id={`${formId}-name`}
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  invalid={Boolean(errors.name)}
                  placeholder="Nome do estabelecimento"
                  autoComplete="organization"
                />
              </Field>
            </div>
          </section>

          <section className="space-y-4 border-t border-line pt-6">
            <div className="flex items-center gap-2">
              <MapPin size={18} className="text-brand-green" />
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink">
                Endereço de entrega
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-6">
              <Field
                label="Rua ou avenida"
                htmlFor={`${formId}-street`}
                error={errors.street}
                required
                className="sm:col-span-4"
              >
                <Input
                  id={`${formId}-street`}
                  value={form.street}
                  onChange={(event) => updateField('street', event.target.value)}
                  invalid={Boolean(errors.street)}
                  placeholder="Rua, avenida ou estrada"
                  autoComplete="address-line1"
                />
              </Field>

              <Field
                label="Número"
                htmlFor={`${formId}-number`}
                error={errors.number}
                required
                className="sm:col-span-2"
              >
                <Input
                  id={`${formId}-number`}
                  value={form.number}
                  onChange={(event) => updateField('number', event.target.value)}
                  invalid={Boolean(errors.number)}
                  placeholder="Ex.: 123 ou S/N"
                />
              </Field>

              <Field
                label="Complemento"
                htmlFor={`${formId}-complement`}
                className="sm:col-span-2"
              >
                <Input
                  id={`${formId}-complement`}
                  value={form.complement}
                  onChange={(event) => updateField('complement', event.target.value)}
                  placeholder="Opcional"
                />
              </Field>

              <Field
                label="Bairro"
                htmlFor={`${formId}-district`}
                error={errors.district}
                required
                className="sm:col-span-2"
              >
                <Input
                  id={`${formId}-district`}
                  value={form.district}
                  onChange={(event) => updateField('district', event.target.value)}
                  invalid={Boolean(errors.district)}
                  placeholder="Bairro"
                />
              </Field>

              <Field
                label="Cidade"
                htmlFor={`${formId}-city`}
                error={errors.city}
                required
                className="sm:col-span-2"
              >
                <Input
                  id={`${formId}-city`}
                  value={form.city}
                  onChange={(event) => updateField('city', event.target.value)}
                  invalid={Boolean(errors.city)}
                  placeholder="Cidade"
                />
              </Field>

              <Field
                label="Estado"
                htmlFor={`${formId}-state`}
                error={errors.state}
                required
                className="sm:col-span-1"
              >
                <Input
                  id={`${formId}-state`}
                  value={form.state}
                  onChange={(event) => updateField('state', event.target.value.toUpperCase())}
                  invalid={Boolean(errors.state)}
                  maxLength={2}
                  placeholder="RS"
                />
              </Field>

              <Field
                label="CEP"
                htmlFor={`${formId}-zip`}
                error={errors.zip}
                className="sm:col-span-2"
              >
                <Input
                  id={`${formId}-zip`}
                  value={form.zip}
                  onChange={(event) => updateField('zip', event.target.value)}
                  invalid={Boolean(errors.zip)}
                  placeholder="00000-000"
                  inputMode="numeric"
                />
              </Field>

              <Field
                label="Latitude"
                htmlFor={`${formId}-lat`}
                error={errors.latitude}
                hint="Opcional. Prioriza a navegação por coordenadas."
                className="sm:col-span-3"
              >
                <Input
                  id={`${formId}-lat`}
                  value={form.latitude}
                  onChange={(event) => updateField('latitude', event.target.value)}
                  invalid={Boolean(errors.latitude)}
                  placeholder="-29.678300"
                  inputMode="decimal"
                />
              </Field>

              <Field
                label="Longitude"
                htmlFor={`${formId}-lng`}
                error={errors.longitude}
                className="sm:col-span-3"
              >
                <Input
                  id={`${formId}-lng`}
                  value={form.longitude}
                  onChange={(event) => updateField('longitude', event.target.value)}
                  invalid={Boolean(errors.longitude)}
                  placeholder="-51.056700"
                  inputMode="decimal"
                />
              </Field>
            </div>
          </section>

          <section className="space-y-4 border-t border-line pt-6">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-brand-green" />
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink">
                Recebimento habitual
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Período habitual" htmlFor={`${formId}-period`} required>
                <Select
                  id={`${formId}-period`}
                  value={form.usualReceivingPeriod}
                  onChange={(event) => handlePeriodChange(event.target.value)}
                >
                  {RECEIVING_PERIODS.map((period) => (
                    <option key={period.value} value={period.value}>
                      {period.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Tempo médio de descarga"
                htmlFor={`${formId}-unload`}
                error={errors.defaultUnloadMinutes}
                hint="Tempo em minutos."
              >
                <Input
                  id={`${formId}-unload`}
                  type="number"
                  min="0"
                  max="240"
                  step="1"
                  value={form.defaultUnloadMinutes}
                  onChange={(event) => updateField('defaultUnloadMinutes', event.target.value)}
                  invalid={Boolean(errors.defaultUnloadMinutes)}
                />
              </Field>
            </div>

            {form.usualReceivingPeriod === 'custom' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Início personalizado"
                  htmlFor={`${formId}-custom-start`}
                  error={errors.customWindowStart}
                >
                  <Input
                    id={`${formId}-custom-start`}
                    type="time"
                    value={form.customWindowStart}
                    onChange={(event) => updateField('customWindowStart', event.target.value)}
                    invalid={Boolean(errors.customWindowStart)}
                  />
                </Field>
                <Field
                  label="Encerramento personalizado"
                  htmlFor={`${formId}-custom-end`}
                  error={errors.customWindowEnd}
                >
                  <Input
                    id={`${formId}-custom-end`}
                    type="time"
                    value={form.customWindowEnd}
                    onChange={(event) => updateField('customWindowEnd', event.target.value)}
                    invalid={Boolean(errors.customWindowEnd)}
                  />
                </Field>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-muted px-3.5 py-3 text-sm">
              <Clock size={16} className="text-ink-soft" />
              <span className="font-medium text-ink">
                {getReceivingPeriodLabel(form.usualReceivingPeriod)}:
              </span>
              <span className="text-ink-soft">
                {resolvedWindow.valid
                  ? formatWindow(resolvedWindow.start, resolvedWindow.end)
                  : 'horário inválido'}
              </span>
            </div>
          </section>

          <section className="space-y-4 border-t border-line pt-6">
            <div className="flex items-center gap-2">
              <Truck size={18} className="text-brand-green" />
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink">
                Acesso e restrições
              </h3>
            </div>

            <Field
              label="Instruções de acesso"
              htmlFor={`${formId}-access`}
              hint="Ex.: entrada lateral, falar com o responsável, estacionar nos fundos."
            >
              <Textarea
                id={`${formId}-access`}
                value={form.accessInstructions}
                onChange={(event) => updateField('accessInstructions', event.target.value)}
                rows={2}
                placeholder="Como o motorista deve chegar e entrar"
              />
            </Field>

            <Field
              label="Restrições para caminhões"
              htmlFor={`${formId}-truck`}
              hint="Ex.: doca baixa, rua estreita, altura limitada."
            >
              <Textarea
                id={`${formId}-truck`}
                value={form.truckRestrictions}
                onChange={(event) => updateField('truckRestrictions', event.target.value)}
                rows={2}
                placeholder="Limitações de acesso do veículo"
              />
            </Field>

            <Field
              label="Observações gerais"
              htmlFor={`${formId}-notes`}
              hint="Informações úteis para as próximas entregas."
            >
              <Textarea
                id={`${formId}-notes`}
                value={form.notes}
                onChange={(event) => updateField('notes', event.target.value)}
                rows={2}
                placeholder="Outras observações do cliente"
              />
            </Field>
          </section>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title={`Excluir ${client?.name ?? 'este cliente'}?`}
        description="O cadastro permanente será removido. As entregas já registradas mantêm os dados do cliente como histórico."
        confirmLabel="Excluir cliente"
        tone="danger"
        loading={deleting}
      />
    </>
  )
}
