import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Layers,
  MapPin,
  PackagePlus,
  Pencil,
  Plus,
  Save,
  Trash2,
  Truck,
  Upload
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import Field from '../components/ui/Field'
import { Input } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import ProgressBar from '../components/ui/ProgressBar'
import Toggle from '../components/ui/Toggle'
import { useToast } from '../components/ui/ToastProvider'
import DeliveryForm from '../components/deliveries/DeliveryForm'
import useActiveLoad from '../hooks/useActiveLoad'
import { useSettings } from '../hooks/useSettings'
import { DELIVERY_STATUS } from '../constants/deliveryStatus'
import {
  createLoadWithDeliveries,
  finalizeLoad,
  findByNumber,
  listAllLoads
} from '../repositories/loadsRepository'
import { listDeliveriesByLoad } from '../repositories/deliveriesRepository'
import { computeLoadStats, findGroupingSuggestions } from '../services/routing/routeEngine'
import { formatAddressShort } from '../utils/address'
import { formatWindow } from '../utils/deliveryWindows'
import { hasValidationErrors, validateLoad } from '../utils/validation'
import { createId } from '../utils/id'
import { todayISO } from '../utils/dates'

function buildInitialForm(settings) {
  return {
    number: '',
    driverName: settings.driverName ?? '',
    vehicle: settings.vehicle ?? '',
    plate: settings.plate ?? '',
    departureDate: todayISO(),
    departureTime: settings.departureTime || '06:50',
    originAddress: settings.departureAddress ?? '',
    defaultUnloadMinutes: settings.defaultUnloadMinutes ?? 15,
    returnToDepot: false
  }
}

export default function NewLoadPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { settings, loading: settingsLoading } = useSettings()
  const { activeLoad, loading: activeLoading } = useActiveLoad()
  const activeDeliveries = useLiveQuery(
    () => (activeLoad?.id ? listDeliveriesByLoad(activeLoad.id) : undefined),
    [activeLoad?.id]
  )
  const allLoads = useLiveQuery(() => listAllLoads(), [])

  const [form, setForm] = useState(() => buildInitialForm(settings))
  const [errors, setErrors] = useState({})
  const [deliveries, setDeliveries] = useState([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingDraft, setEditingDraft] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [finalizeOpen, setFinalizeOpen] = useState(false)
  const [finalizing, setFinalizing] = useState(false)
  const initialized = useRef(false)

  useEffect(() => {
    if (!settingsLoading && !initialized.current) {
      setForm(buildInitialForm(settings))
      initialized.current = true
    }
  }, [settingsLoading, settings])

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

  function handleSaveDraft(payload, currentDraft) {
    if (currentDraft) {
      setDeliveries((current) =>
        current.map((delivery) =>
          delivery.id === currentDraft.id
            ? { ...delivery, ...payload, id: delivery.id, sequence: delivery.sequence }
            : delivery
        )
      )
      toast.success('Entrega atualizada na carga.')
      return
    }

    setDeliveries((current) => [
      ...current,
      {
        ...payload,
        id: createId('draft'),
        sequence: current.length + 1,
        status: DELIVERY_STATUS.PENDING
      }
    ])
    toast.success('Entrega adicionada à carga.')
  }

  function removeDraft(delivery) {
    setDeliveries((current) =>
      current
        .filter((item) => item.id !== delivery.id)
        .map((item, index) => ({ ...item, sequence: index + 1 }))
    )
    toast.success('Entrega removida da carga.')
  }

  function moveDraft(delivery, direction) {
    setDeliveries((current) => {
      const index = current.findIndex((item) => item.id === delivery.id)
      const targetIndex = index + (direction === 'up' ? -1 : 1)

      if (index < 0 || targetIndex < 0 || targetIndex >= current.length) return current

      const next = [...current]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)

      return next.map((item, itemIndex) => ({ ...item, sequence: itemIndex + 1 }))
    })
  }

  async function handleFinalizeActive() {
    const pending = computeLoadStats(activeDeliveries ?? []).pending

    if (pending > 0) {
      toast.error(
        `Ainda existem ${pending} entrega(s) pendente(s). Resolva todas antes de finalizar a carga.`
      )
      setFinalizeOpen(false)
      return
    }

    setFinalizing(true)

    try {
      await finalizeLoad(activeLoad.id)
      toast.success('Carga ativa finalizada. Agora você pode criar uma nova carga.')
      setFinalizeOpen(false)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível finalizar a carga ativa.')
    } finally {
      setFinalizing(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const validationErrors = validateLoad(form, {
      existingNumbers: (allLoads ?? []).map((load) => load.number)
    })

    if (deliveries.length === 0) {
      toast.error('Adicione pelo menos uma entrega antes de criar a carga.')
      return
    }

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors)
      toast.error('Revise os campos destacados antes de criar a carga.')
      return
    }

    setSaving(true)

    try {
      const duplicateLoad = await findByNumber(form.number)

      if (duplicateLoad) {
        setErrors({ number: 'Já existe uma carga com este número.' })
        toast.error('Já existe uma carga com este número.')
        return
      }

      const result = await createLoadWithDeliveries(
        {
          number: form.number.trim(),
          driverName: form.driverName.trim(),
          vehicle: form.vehicle.trim(),
          plate: form.plate.trim(),
          departureDate: form.departureDate,
          departureTime: form.departureTime,
          originAddress: form.originAddress.trim(),
          defaultUnloadMinutes: Number(form.defaultUnloadMinutes),
          returnToDepot: Boolean(form.returnToDepot)
        },
        deliveries.map(({ id, sequence, ...delivery }) => delivery)
      )

      toast.success(
        `Carga ${result.load.number} criada com ${result.deliveries.length} entrega(s).`
      )
      navigate('/rota')
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível criar a carga.')
    } finally {
      setSaving(false)
    }
  }

  if (activeLoading || (activeLoad && activeDeliveries === undefined)) {
    return <PageLoader label="Verificando a carga ativa..." />
  }

  if (activeLoad) {
    const activeStats = computeLoadStats(activeDeliveries ?? [])

    return (
      <>
        <PageHeader
          eyebrow="Nova carga"
          title="Já existe uma carga ativa"
          description="O DINAMICO mantém uma carga ativa por vez para evitar misturar notas e progressos."
          actions={
            <Button as={Link} to="/rota" variant="primary" icon={Truck}>
              Continuar carga ativa
            </Button>
          }
        />

        <Card className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="info">Em andamento</Badge>
                <Badge tone="neutral" icon={FileText}>
                  {activeLoad.number}
                </Badge>
                {activeLoad.isDemo && <Badge tone="warning">Demonstração</Badge>}
              </div>
              <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">
                Carga {activeLoad.number}
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                {activeLoad.driverName} · {activeLoad.vehicle}
                {activeLoad.plate ? ` · ${activeLoad.plate}` : ''}
              </p>
              <p className="mt-2 text-xs text-ink-soft">
                {activeStats.delivered} de {activeStats.total} entregas concluídas ·{' '}
                {activeStats.pending} pendente(s)
              </p>
              <ProgressBar value={activeStats.progress} className="mt-3 max-w-sm" />
            </div>

            <Button as={Link} to="/rota" variant="secondary" icon={Truck}>
              Abrir minha rota
            </Button>
          </div>

          {activeStats.pending > 0 ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-brand-orange/30 bg-brand-orange/10 px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:text-orange-200"
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Finalização bloqueada: ainda existem {activeStats.pending} entrega(s) pendente(s).
                Resolva todas as entregas na rota antes de finalizar a carga.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-surface-muted px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Todas as entregas foram processadas. Você pode finalizar a carga para criar outra.
                Se a carga ativa for uma demonstração, ela também pode ser removida em
                Configurações.
              </p>
            </div>
          )}

          <div className="mt-4">
            <Button
              variant="outline"
              icon={CheckCircle2}
              onClick={() => {
                if (activeStats.pending > 0) {
                  toast.error(
                    `Ainda existem ${activeStats.pending} entrega(s) pendente(s). Resolva todas antes de finalizar a carga.`
                  )
                  return
                }
                setFinalizeOpen(true)
              }}
              disabled={activeStats.pending > 0 || finalizing}
              title={
                activeStats.pending > 0
                  ? 'Resolva as entregas pendentes antes de finalizar'
                  : 'Finalizar carga ativa'
              }
            >
              Finalizar carga ativa
            </Button>
          </div>
        </Card>

        <ConfirmDialog
          open={finalizeOpen && activeStats.pending === 0}
          onClose={() => {
            if (!finalizing) setFinalizeOpen(false)
          }}
          onConfirm={handleFinalizeActive}
          title="Finalizar a carga ativa?"
          description="Todas as entregas foram processadas. A carga será movida para o histórico."
          confirmLabel="Finalizar carga"
          tone="primary"
          loading={finalizing}
        />
      </>
    )
  }

  const suggestions = findGroupingSuggestions(deliveries)

  return (
    <>
      <PageHeader
        eyebrow="Nova carga"
        title="Montar nova carga"
        description="Cadastre os dados da saída e adicione as entregas. O progresso será salvo automaticamente no dispositivo."
      />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Card className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
              <Truck size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-ink">Dados da carga</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                O número da carga deve ser único. Os demais dados podem vir das configurações.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field
              label="Número da carga"
              htmlFor="load-number"
              error={errors.number}
              required
            >
              <Input
                id="load-number"
                value={form.number}
                onChange={(event) => updateField('number', event.target.value)}
                invalid={Boolean(errors.number)}
                placeholder="Ex.: 2026-001"
                autoComplete="off"
              />
            </Field>

            <Field
              label="Nome do motorista"
              htmlFor="load-driver"
              error={errors.driverName}
              required
            >
              <Input
                id="load-driver"
                value={form.driverName}
                onChange={(event) => updateField('driverName', event.target.value)}
                invalid={Boolean(errors.driverName)}
                placeholder="Nome do motorista"
                autoComplete="name"
              />
            </Field>

            <Field label="Veículo" htmlFor="load-vehicle" error={errors.vehicle} required>
              <Input
                id="load-vehicle"
                value={form.vehicle}
                onChange={(event) => updateField('vehicle', event.target.value)}
                invalid={Boolean(errors.vehicle)}
                placeholder="Ex.: Volkswagen Delivery"
              />
            </Field>

            <Field label="Placa" htmlFor="load-plate" hint="Opcional.">
              <Input
                id="load-plate"
                value={form.plate}
                onChange={(event) => updateField('plate', event.target.value.toUpperCase())}
                placeholder="ABC1D23"
                maxLength={8}
              />
            </Field>

            <Field
              label="Data de saída"
              htmlFor="load-date"
              error={errors.departureDate}
              required
            >
              <Input
                id="load-date"
                type="date"
                value={form.departureDate}
                onChange={(event) => updateField('departureDate', event.target.value)}
                invalid={Boolean(errors.departureDate)}
              />
            </Field>

            <Field
              label="Horário de saída"
              htmlFor="load-time"
              error={errors.departureTime}
              required
            >
              <Input
                id="load-time"
                type="time"
                value={form.departureTime}
                onChange={(event) => updateField('departureTime', event.target.value)}
                invalid={Boolean(errors.departureTime)}
              />
            </Field>

            <Field
              label="Endereço de origem"
              htmlFor="load-origin"
              error={errors.originAddress}
              hint="Endereço padrão da distribuidora para esta carga."
              required
              className="sm:col-span-2"
            >
              <Input
                id="load-origin"
                value={form.originAddress}
                onChange={(event) => updateField('originAddress', event.target.value)}
                invalid={Boolean(errors.originAddress)}
                placeholder="Cidade, estado ou endereço completo"
              />
            </Field>

            <Field
              label="Tempo médio de descarga"
              htmlFor="load-unload"
              error={errors.defaultUnloadMinutes}
              hint="Usado como padrão nas entregas."
            >
              <Input
                id="load-unload"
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

          <div className="mt-4 rounded-xl border border-line bg-surface-muted/40 p-3.5">
            <Toggle
              checked={Boolean(form.returnToDepot)}
              onChange={(value) => updateField('returnToDepot', value)}
              label="Retorno à distribuidora"
              description="Marque se o veículo deve retornar à origem ao final das entregas."
            />
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/10 text-emerald-700 dark:text-brand-green">
                <PackagePlus size={20} />
              </div>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Entregas da carga
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  {deliveries.length} entrega(s) · {deliveries.length} parada(s) inicial(is)
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingDraft(null)
                setFormOpen(true)
              }}
            >
              Adicionar entrega
            </Button>
          </div>

          <div className="mt-4">
            {deliveries.length === 0 ? (
              <EmptyState
                compact
                icon={PackagePlus}
                title="Nenhuma entrega adicionada"
                description="Adicione a primeira entrega para montar a carga. Você pode editar, excluir e reordenar antes de salvar."
                action={
                  <Button
                    variant="outline"
                    icon={Plus}
                    onClick={() => {
                      setEditingDraft(null)
                      setFormOpen(true)
                    }}
                  >
                    Adicionar primeira entrega
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {deliveries.map((delivery, index) => (
                  <div
                    key={delivery.id}
                    className="rounded-xl border border-line bg-surface-muted/40 p-3"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-navy text-xs font-extrabold text-white">
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-ink">
                              {delivery.invoiceNumber
                                ? `NF ${delivery.invoiceNumber}${
                                    delivery.invoiceSeries
                                      ? ` · série ${delivery.invoiceSeries}`
                                      : ''
                                  }`
                                : `Entrega ${index + 1}`}
                            </p>
                            <Badge tone="neutral">{delivery.clientName}</Badge>
                          </div>
                          <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                            <MapPin size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                            {formatAddressShort(delivery)}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
                            <span className="inline-flex items-center gap-1">
                              <Clock size={12} aria-hidden="true" />
                              {formatWindow(delivery.windowStart, delivery.windowEnd)}
                            </span>
                            <span>Descarga: {delivery.unloadMinutes} min</span>
                          </div>
                          {delivery.notes && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">
                              {delivery.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() => moveDraft(delivery, 'up')}
                          disabled={index === 0}
                          className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                          aria-label={`Mover entrega ${delivery.invoiceNumber || delivery.clientName} para cima`}
                        >
                          <ArrowUp size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDraft(delivery, 'down')}
                          disabled={index === deliveries.length - 1}
                          className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                          aria-label={`Mover entrega ${delivery.invoiceNumber || delivery.clientName} para baixo`}
                        >
                          <ArrowDown size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDraft(delivery)
                            setFormOpen(true)
                          }}
                          className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:text-ink"
                          aria-label={`Editar entrega ${delivery.invoiceNumber || delivery.clientName}`}
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(delivery)}
                          className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-red-500 transition hover:bg-brand-red/10"
                          aria-label={`Excluir entrega ${delivery.invoiceNumber || delivery.clientName}`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {suggestions.length > 0 && (
            <div className="mt-4 rounded-xl border border-sky-500/25 bg-sky-500/5 p-3.5">
              <div className="flex items-center gap-2">
                <Layers size={17} className="text-sky-600 dark:text-sky-400" />
                <p className="text-sm font-bold text-ink">Sugestão de agrupamento</p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                Estas notas ficarão na mesma parada na rota porque estão no mesmo endereço e têm
                horários compatíveis:
              </p>
              <ul className="mt-2 space-y-1.5">
                {suggestions.map((suggestion) => (
                  <li
                    key={suggestion.addressKey}
                    className="text-xs leading-relaxed text-ink-soft"
                  >
                    <span className="font-semibold text-ink">
                      {formatAddressShort(suggestion.address)}
                    </span>{' '}
                    —{' '}
                    {suggestion.deliveries
                      .map((delivery) =>
                        delivery.invoiceNumber
                          ? `NF ${delivery.invoiceNumber}`
                          : delivery.clientName
                      )
                      .join(', ')}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                As notas continuam individuais e podem ser editadas separadamente. Endereços
                diferentes nunca são agrupados automaticamente.
              </p>
            </div>
          )}

          <div className="mt-4 flex items-start gap-3 rounded-xl border border-dashed border-line bg-surface/60 p-3.5">
            <Upload size={18} className="mt-0.5 shrink-0 text-ink-soft" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-ink">Importação de notas fiscais</p>
                <Badge tone="neutral">Etapa futura</Badge>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                XML, PDF, CSV, planilhas e OCR com Tesseract.js serão adicionados em uma próxima
                etapa. Nesta versão, o cadastro é manual e nenhum arquivo é enviado para servidores.
              </p>
            </div>
          </div>
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button as={Link} to="/" variant="outline">
            Cancelar
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={saving}>
            Criar carga
          </Button>
        </div>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          Campos com * são obrigatórios. O rascunho desta tela fica apenas na memória até você
          clicar em Criar carga.
        </p>
      </form>

      <DeliveryForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingDraft(null)
        }}
        onSave={handleSaveDraft}
        onDelete={removeDraft}
        delivery={editingDraft}
        existingDeliveries={deliveries}
        continuous={!editingDraft}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) removeDraft(deleteTarget)
          setDeleteTarget(null)
        }}
        title={`Excluir a entrega ${
          deleteTarget?.invoiceNumber || deleteTarget?.clientName || ''
        }?`}
        description="A entrega será removida do rascunho da carga."
        confirmLabel="Excluir entrega"
        tone="danger"
      />
    </>
  )
}
