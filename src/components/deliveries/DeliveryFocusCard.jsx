import { useId, useState } from 'react'
import {
  AlertTriangle,
  Clock,
  MapPin,
  Navigation,
  PackageCheck,
  Pencil
} from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { useToast } from '../ui/ToastProvider'
import { STATUS_ACTIONS } from '../../constants/deliveryActions'
import { getStatusMeta } from '../../constants/deliveryStatus'
import { formatAddressShort } from '../../utils/address'
import { formatWindow } from '../../utils/deliveryWindows'

export default function DeliveryFocusCard({
  delivery,
  stop,
  onOpenMaps,
  onStatusAction,
  onOccurrence,
  onEdit
}) {
  const toast = useToast()
  const titleId = useId()
  const [busyAction, setBusyAction] = useState(null)
  const statusMeta = getStatusMeta(delivery.status)

  async function runAction(key, action) {
    if (busyAction) return

    setBusyAction(key)

    try {
      await action()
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
      aria-labelledby={titleId}
      className="card overflow-hidden border-brand-green/40 ring-2 ring-brand-green/15"
    >
      <div className="border-b border-line bg-brand-green/5 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success" icon={PackageCheck}>
            Entrega atual
          </Badge>
          {stop?.sequence && <Badge tone="neutral">Parada {stop.sequence}</Badge>}
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          <Badge tone="neutral">{delivery.clientName}</Badge>
        </div>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-extrabold tracking-tight text-ink">
              {delivery.invoiceNumber
                ? `NF ${delivery.invoiceNumber}${
                    delivery.invoiceSeries ? ` · série ${delivery.invoiceSeries}` : ''
                  }`
                : 'Entrega'}
            </h2>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-relaxed text-ink-soft">
              <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{formatAddressShort(delivery)}</span>
            </p>
          </div>

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(delivery)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition hover:text-ink"
              aria-label={`Editar entrega ${delivery.invoiceNumber || delivery.clientName}`}
              title="Editar entrega"
            >
              <Pencil size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} aria-hidden="true" />
            {formatWindow(delivery.windowStart, delivery.windowEnd)}
          </span>
          <span>Descarga: {delivery.unloadMinutes ?? 0} min</span>
        </div>

        {delivery.notes && (
          <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs leading-relaxed text-ink-soft">
            {delivery.notes}
          </p>
        )}

        {(delivery.occurrence || delivery.occurrenceReason) && (
          <p className="flex items-start gap-1.5 rounded-lg bg-brand-red/10 px-3 py-2 text-xs leading-relaxed text-red-700 dark:text-red-400">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {delivery.occurrenceReason && (
                <span className="font-semibold">{delivery.occurrenceReason}: </span>
              )}
              {delivery.occurrence}
            </span>
          </p>
        )}

        {delivery.status === 'closed' && (
          <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-brand-orange">
            Cliente fechado. Você pode tentar esta entrega novamente mais tarde.
          </p>
        )}

        <Button variant="secondary" icon={Navigation} onClick={handleOpenMaps} className="w-full">
          Abrir no Google Maps
        </Button>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STATUS_ACTIONS.map((action) => {
            const Icon = action.icon

            return (
              <Button
                key={action.status}
                variant={action.variant}
                size="sm"
                icon={Icon}
                onClick={() =>
                  runAction(action.status, () => onStatusAction(delivery, action.status))
                }
                loading={busyAction === action.status}
                disabled={Boolean(busyAction)}
                className="whitespace-normal text-center leading-tight"
                title={action.label}
              >
                {action.shortLabel}
              </Button>
            )
          })}

          <Button
            variant="outline"
            size="sm"
            icon={AlertTriangle}
            onClick={() => onOccurrence(delivery)}
            disabled={Boolean(busyAction)}
            className="whitespace-normal text-center leading-tight"
          >
            Ocorrência
          </Button>
        </div>
      </div>
    </section>
  )
}
