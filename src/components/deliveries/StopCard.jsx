import { useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Navigation,
  Pencil
} from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { useToast } from '../ui/ToastProvider'
import { STATUS_ACTIONS } from '../../constants/deliveryActions'
import { DELIVERY_STATUS, getStatusMeta, isRetryableStatus } from '../../constants/deliveryStatus'
import { formatAddressShort } from '../../utils/address'
import { formatWindow } from '../../utils/deliveryWindows'
import { formatTimeBR } from '../../utils/dates'

export default function StopCard({
  stop,
  readOnly = false,
  isNext = false,
  canMoveUp = false,
  canMoveDown = false,
  onOpenMaps,
  onStatusAction,
  onOccurrence,
  onEditDelivery,
  onMoveUp,
  onMoveDown
}) {
  const toast = useToast()
  const [busyAction, setBusyAction] = useState(null)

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
      onOpenMaps(stop)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível abrir a navegação.')
    }
  }

  const actionableCount = stop.deliveries.filter((delivery) =>
    isRetryableStatus(delivery.status)
  ).length
  const resolutionDisabled = readOnly || actionableCount === 0 || Boolean(busyAction)

  return (
    <article
      className={`card overflow-hidden ${
        isNext ? 'border-brand-green/40 ring-2 ring-brand-green/15' : ''
      }`}
    >
      <div className="flex flex-col gap-3 border-b border-line bg-surface-muted/50 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
              isNext ? 'bg-brand-green text-brand-navy' : 'bg-brand-navy text-white'
            }`}
            aria-label={`Parada ${stop.sequence}`}
          >
            {stop.sequence}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold leading-tight text-ink">{stop.clientName}</h3>
              {isNext && <Badge tone="success">Próxima</Badge>}
              {stop.totalNotes > 1 && (
                <Badge tone="info" icon={Layers}>
                  {stop.totalNotes} notas
                </Badge>
              )}
              {stop.allDelivered && (
                <Badge tone="success" icon={CheckCircle2}>
                  Concluída
                </Badge>
              )}
            </div>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-relaxed text-ink-soft">
              <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{formatAddressShort(stop.address)}</span>
            </p>
          </div>
        </div>

        {!readOnly && (
          <div className="flex shrink-0 gap-1 self-start">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
              aria-label={`Mover parada ${stop.sequence} para cima`}
              title="Mover para cima"
            >
              <ArrowUp size={18} />
            </button>
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
              aria-label={`Mover parada ${stop.sequence} para baixo`}
              title="Mover para baixo"
            >
              <ArrowDown size={18} />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4 p-4">
        <div className="space-y-2.5">
          {stop.deliveries.map((delivery) => {
            const statusMeta = getStatusMeta(delivery.status)

            return (
              <div
                key={delivery.id}
                className="rounded-xl border border-line bg-surface-muted/40 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">
                      {delivery.invoiceNumber ? (
                        <>
                          NF {delivery.invoiceNumber}
                          {delivery.invoiceSeries ? (
                            <span className="font-medium text-ink-soft">
                              {' '}
                              · série {delivery.invoiceSeries}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        'Entrega'
                      )}
                    </p>
                    {stop.totalNotes > 1 && (
                      <p className="mt-0.5 text-xs font-medium text-ink-soft">
                        {delivery.clientName}
                        {delivery.internalCode ? ` · ${delivery.internalCode}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => onEditDelivery(delivery)}
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-soft transition hover:bg-surface hover:text-ink"
                        aria-label={`Editar entrega ${delivery.invoiceNumber || delivery.clientName}`}
                        title="Editar entrega"
                      >
                        <Pencil size={17} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} aria-hidden="true" />
                    {formatWindow(delivery.windowStart, delivery.windowEnd)}
                  </span>
                  <span>Descarga: {delivery.unloadMinutes ?? 0} min</span>
                  {delivery.status === DELIVERY_STATUS.DELIVERED && delivery.completedAt && (
                    <span className="font-medium text-emerald-700 dark:text-brand-green">
                      Concluída às {formatTimeBR(delivery.completedAt)}
                    </span>
                  )}
                </div>

                {delivery.notes && (
                  <p className="mt-2 rounded-lg bg-surface px-2.5 py-2 text-xs leading-relaxed text-ink-soft">
                    {delivery.notes}
                  </p>
                )}

                {(delivery.occurrence || delivery.occurrenceReason) && (
                  <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-brand-red/10 px-2.5 py-2 text-xs leading-relaxed text-red-700 dark:text-red-400">
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {delivery.occurrenceReason && (
                        <span className="font-semibold">{delivery.occurrenceReason}: </span>
                      )}
                      {delivery.occurrence}
                    </span>
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {stop.totalNotes > 1 && !readOnly && (
          <p className="text-xs leading-relaxed text-ink-soft">
            {actionableCount === stop.totalNotes
              ? `As ações de situação valem para as ${stop.totalNotes} notas desta parada.`
              : actionableCount > 0
                ? `As ações de situação valem apenas para as ${actionableCount} notas ainda abertas desta parada.`
                : 'Nenhuma nota desta parada está aberta para novas ações.'}
          </p>
        )}

        {stop.allDelivered && !readOnly && (
          <p className="rounded-xl bg-brand-green/10 px-3 py-2 text-xs leading-relaxed text-emerald-800 dark:text-brand-green">
            Todas as notas desta parada estão marcadas como Feito. Para corrigir uma situação,
            use &quot;Desfazer última alteração&quot; no topo da tela.
          </p>
        )}

        <Button
          variant="secondary"
          icon={Navigation}
          onClick={handleOpenMaps}
          className="w-full"
        >
          Abrir no Google Maps
        </Button>

        {!readOnly && (
          <div className="space-y-2">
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
                      runAction(action.status, () => onStatusAction(stop, action.status))
                    }
                    loading={busyAction === action.status}
                    disabled={resolutionDisabled}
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
                onClick={() => onOccurrence(stop)}
                disabled={Boolean(busyAction)}
                className="whitespace-normal text-center leading-tight"
              >
                Ocorrência
              </Button>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
