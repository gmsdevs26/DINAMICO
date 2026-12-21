import { useEffect, useId, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  MapPin,
  Navigation,
  PackageCheck,
  Pencil
} from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { useToast } from '../ui/ToastProvider'
import { STATUS_ACTIONS } from '../../constants/deliveryActions'
import { DELIVERY_STATUS, getStatusMeta, isRetryableStatus } from '../../constants/deliveryStatus'
import { PROXIMITY_STATUS, SELECTION_SOURCE } from '../../services/routing/selection'
import { formatAddressFull } from '../../utils/address'
import { formatWindow } from '../../utils/deliveryWindows'
import { formatTimeBR } from '../../utils/dates'

const CARD_STATUS_CLASSES = {
  pending: 'border-white/15 bg-white/10 text-white',
  delivered: 'border-brand-green/40 bg-brand-green/20 text-emerald-100',
  closed: 'border-brand-orange/45 bg-brand-orange/20 text-orange-100',
  skipped: 'border-brand-orange/45 bg-brand-orange/20 text-orange-100',
  partial_return: 'border-brand-orange/45 bg-brand-orange/20 text-orange-100',
  full_return: 'border-brand-red/50 bg-brand-red/20 text-red-100'
}

function ProximityNote({ selection }) {
  if (!selection) return null

  if (selection.proximityStatus === PROXIMITY_STATUS.ESTIMATED) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-sky-500/10 px-3 py-2.5 text-xs leading-relaxed text-sky-800 dark:text-sky-300">
        <Navigation size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          <span className="font-bold">
            {selection.candidate?.distanceLabel} em linha reta
          </span>{' '}
          a partir da sua localização atual. É uma estimativa Haversine, não uma distância por
          estrada.
        </span>
      </p>
    )
  }

  if (selection.proximityStatus === PROXIMITY_STATUS.NO_DRIVER_LOCATION) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
        <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Localização do motorista indisponível. A proximidade não pôde ser calculada; use a
          seleção manual se necessário.
        </span>
      </p>
    )
  }

  if (
    selection.proximityStatus === PROXIMITY_STATUS.NO_COORDINATES ||
    selection.proximityStatus === PROXIMITY_STATUS.UNAVAILABLE
  ) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
        <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Esta entrega não possui coordenadas confirmadas. A proximidade não pôde ser calculada;
          use a seleção manual se necessário.
        </span>
      </p>
    )
  }

  return null
}

export default function DeliveryFocusCard({
  delivery,
  stop,
  selection,
  onOpenMaps,
  onStatusAction,
  onOccurrence,
  onEdit
}) {
  const toast = useToast()
  const titleId = useId()
  const timerRef = useRef(null)
  const [busyAction, setBusyAction] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const statusMeta = getStatusMeta(delivery.status)
  const windowInfo = selection?.candidate?.windowInfo ?? null
  const invoiceLabel = delivery.invoiceNumber
    ? `NF ${delivery.invoiceNumber}${delivery.invoiceSeries ? ` · série ${delivery.invoiceSeries}` : ''}`
    : 'Nota fiscal não informada'
  const fullAddress = formatAddressFull(delivery) || 'Endereço não informado'
  const windowLabel = windowInfo?.label ?? formatWindow(delivery.windowStart, delivery.windowEnd)
  const rawWindow = formatWindow(delivery.windowStart, delivery.windowEnd)
  const remainingAtStop = stop
    ? stop.deliveries.filter(
        (item) => item.id !== delivery.id && isRetryableStatus(item.status)
      ).length
    : 0
  const secondaryActions = STATUS_ACTIONS.filter(
    (action) => action.status !== DELIVERY_STATUS.DELIVERED
  )

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current)
  }, [])

  useEffect(() => {
    setBusyAction(null)
  }, [delivery.id])

  async function runAction(key, action) {
    if (busyAction) return

    setBusyAction(key)

    try {
      const result = await action()

      if (key === DELIVERY_STATUS.DELIVERED) {
        const appliedAt = result?.appliedAt ?? new Date().toISOString()
        setConfirmation({ time: formatTimeBR(appliedAt) })
        window.clearTimeout(timerRef.current)
        timerRef.current = window.setTimeout(() => setConfirmation(null), 1100)
      }
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível concluir a ação.')
    } finally {
      setBusyAction(null)
    }
  }

  function handleOpenMaps() {
    try {
      onOpenMaps(delivery)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível abrir a navegação.')
    }
  }

  return (
    <section
      aria-label={`Entrega atual — ${invoiceLabel} — ${delivery.clientName}`}
      className="relative overflow-hidden rounded-3xl border border-brand-green/35 bg-surface shadow-[0_18px_50px_-24px_rgba(11,18,32,0.55)] ring-1 ring-brand-green/10"
    >
      {confirmation && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-3xl bg-brand-navy/90 px-6 text-center backdrop-blur-sm animate-fade-in"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-green text-brand-navy animate-check-pop">
            <CheckCircle2 size={36} aria-hidden="true" />
          </span>
          <p className="text-lg font-extrabold tracking-tight text-white">Entrega confirmada</p>
          <p className="text-sm font-medium text-emerald-100">Registrada às {confirmation.time}</p>
        </div>
      )}

      <div className="relative overflow-hidden bg-brand-navy px-5 pb-5 pt-5 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-green/20 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green px-2.5 py-1 text-xs font-bold text-brand-navy">
            <PackageCheck size={13} aria-hidden="true" />
            Entrega atual
          </span>
          {stop?.sequence && (
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white">
              Parada {stop.sequence}
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
              CARD_STATUS_CLASSES[delivery.status] ?? CARD_STATUS_CLASSES.pending
            }`}
          >
            {statusMeta.label}
          </span>
          {selection?.source === SELECTION_SOURCE.MANUAL && (
            <span className="inline-flex items-center rounded-full border border-sky-300/30 bg-sky-400/15 px-2.5 py-1 text-xs font-semibold text-sky-100">
              Seleção manual
            </span>
          )}
        </div>

        <div className="relative mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-2xl font-extrabold leading-tight tracking-tight text-white"
            >
              {delivery.clientName}
            </h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-emerald-200">
              <FileText size={15} aria-hidden="true" />
              {invoiceLabel}
            </p>
          </div>

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(delivery)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/15"
              aria-label={`Editar entrega ${delivery.invoiceNumber || delivery.clientName}`}
              title="Editar entrega"
            >
              <Pencil size={18} />
            </button>
          )}
        </div>

        <p className="relative mt-4 flex items-start gap-2 text-[15px] font-medium leading-relaxed text-slate-100">
          <MapPin size={18} className="mt-1 shrink-0 text-brand-green" aria-hidden="true" />
          <span>{fullAddress}</span>
        </p>

        <div className="relative mt-4 flex flex-wrap gap-2">
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
            <Clock size={14} className="text-brand-green" aria-hidden="true" />
            {rawWindow}
          </span>
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
            Descarga ~{delivery.unloadMinutes ?? 0} min
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {delivery.status === DELIVERY_STATUS.CLOSED && (
          <p className="flex items-start gap-2 rounded-xl border border-brand-orange/25 bg-brand-orange/10 px-3.5 py-3 text-sm font-medium leading-relaxed text-amber-800 dark:text-orange-200">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            Cliente fechado. Você pode tentar esta entrega novamente mais tarde.
          </p>
        )}

        {windowInfo && windowInfo.state === 'upcoming' && (
          <p className="flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/10 px-3.5 py-3 text-sm leading-relaxed text-sky-800 dark:text-sky-300">
            <Clock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Fora do horário de recebimento agora. {windowInfo.label}. Você pode aguardar ou
              escolher outra entrega.
            </span>
          </p>
        )}

        {windowInfo?.state === 'late' && (
          <p className="flex items-start gap-2 rounded-xl border border-brand-orange/25 bg-brand-orange/10 px-3.5 py-3 text-sm leading-relaxed text-amber-800 dark:text-orange-200">
            <Clock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {windowInfo.label}. Ainda é possível tentar a entrega ou registrar uma ocorrência.
            </span>
          </p>
        )}

        {windowInfo?.state === 'open' && windowInfo.needsImmediateStart && (
          <p className="flex items-start gap-2 rounded-xl border border-brand-green/25 bg-brand-green/10 px-3.5 py-3 text-sm leading-relaxed text-emerald-800 dark:text-brand-green">
            <Clock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {windowInfo.label}. Com a descarga média de {delivery.unloadMinutes ?? 0} min,
              inicie agora para concluir dentro da janela.
            </span>
          </p>
        )}

        {windowInfo?.state === 'open' && !windowInfo.needsImmediateStart && (
          <p className="flex items-center gap-2 text-xs font-medium text-ink-soft">
            <Clock size={14} aria-hidden="true" />
            Janela aberta — {windowInfo.label}
          </p>
        )}

        <ProximityNote selection={selection} />

        {remainingAtStop > 0 && (
          <p className="flex items-start gap-2 rounded-xl bg-surface-muted px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
            <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Este endereço possui mais {remainingAtStop} nota(s) pendente(s). Confirme cada nota
              individualmente, sem novo deslocamento.
            </span>
          </p>
        )}

        {delivery.notes && (
          <div className="rounded-xl border border-line bg-surface-muted/70 px-3.5 py-3">
            <p className="text-xs font-bold text-ink">Observações importantes</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{delivery.notes}</p>
          </div>
        )}

        {(delivery.occurrence || delivery.occurrenceReason) && (
          <p className="flex items-start gap-2 rounded-xl bg-brand-red/10 px-3.5 py-3 text-xs leading-relaxed text-red-700 dark:text-red-300">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {delivery.occurrenceReason && (
                <span className="font-bold">{delivery.occurrenceReason}: </span>
              )}
              {delivery.occurrence}
            </span>
          </p>
        )}

        <div className="grid gap-2.5">
          <Button
            variant="secondary"
            size="lg"
            icon={Navigation}
            onClick={handleOpenMaps}
            className="w-full"
          >
            Iniciar navegação
          </Button>
          <Button
            variant="primary"
            size="lg"
            icon={PackageCheck}
            onClick={() =>
              runAction(DELIVERY_STATUS.DELIVERED, () =>
                onStatusAction(delivery, DELIVERY_STATUS.DELIVERED)
              )
            }
            loading={busyAction === DELIVERY_STATUS.DELIVERED}
            disabled={Boolean(busyAction)}
            className="w-full"
          >
            Confirmar entrega
          </Button>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold text-ink-soft">Outras ações desta entrega</p>
          <div className="grid grid-cols-2 gap-2">
            {secondaryActions.map((action) => {
              const Icon = action.icon

              return (
                <Button
                  key={action.status}
                  variant={action.variant}
                  icon={Icon}
                  onClick={() =>
                    runAction(action.status, () => onStatusAction(delivery, action.status))
                  }
                  loading={busyAction === action.status}
                  disabled={Boolean(busyAction)}
                  className="min-h-12 whitespace-normal px-2.5 text-center text-xs leading-tight"
                  title={action.label}
                >
                  {action.label}
                </Button>
              )
            })}

            <Button
              variant="outline"
              icon={AlertTriangle}
              onClick={() => onOccurrence(delivery)}
              disabled={Boolean(busyAction)}
              className="col-span-2 min-h-12 whitespace-normal px-2.5 text-center text-xs leading-tight sm:col-span-2"
            >
              Registrar ocorrência
            </Button>
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          O Google Maps pode não considerar restrições de caminhões. Confirme acesso, altura e
          largura antes de seguir.
        </p>
      </div>
    </section>
  )
}
