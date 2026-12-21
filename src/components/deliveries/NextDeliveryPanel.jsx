import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  ListFilter,
  LocateFixed,
  MapPin,
  Navigation
} from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { formatAddressShort } from '../../utils/address'

function LocationControl({ location }) {
  if (location.status === 'granted' && location.hasLocation) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-brand-green">
          <CheckCircle2 size={15} aria-hidden="true" />
          Localização ativa
        </span>
        <Button
          variant="ghost"
          icon={LocateFixed}
          onClick={location.requestLocation}
          className="min-h-12 px-3 text-xs"
        >
          Atualizar
        </Button>
      </div>
    )
  }

  if (location.status === 'requesting') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft">
        <Navigation size={15} className="animate-pulse" aria-hidden="true" />
        Obtendo localização...
      </span>
    )
  }

  const unavailable = location.status === 'denied' || location.status === 'unsupported'

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
        <AlertCircle size={15} aria-hidden="true" />
        {unavailable
          ? 'Localização indisponível'
          : 'Localização ainda não ativada'}
      </span>
      {!unavailable && (
        <Button
          variant="outline"
          icon={LocateFixed}
          onClick={location.requestLocation}
          className="min-h-12 w-full px-3 text-xs sm:w-auto"
        >
          {location.status === 'idle' ? 'Ativar localização' : 'Tentar novamente'}
        </Button>
      )}
    </div>
  )
}

export default function NextDeliveryPanel({
  selection,
  location,
  onSelectDelivery,
  manualDeliveryId
}) {
  const [manualOpen, setManualOpen] = useState(false)
  const ranked = selection?.ranked ?? []
  const upcoming = selection?.upcoming ?? []
  const showUpcoming =
    Boolean(selection?.delivery) && !selection.hasAvailableNow && upcoming.length > 0

  function handleSelect(deliveryId) {
    onSelectDelivery(deliveryId)
    setManualOpen(false)
  }

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <LocationControl location={location} />
        <Button
          variant="outline"
          icon={ListFilter}
          onClick={() => setManualOpen(true)}
          disabled={ranked.length === 0}
          className="min-h-12 w-full shrink-0 text-xs sm:w-auto"
        >
          Escolher entrega
        </Button>
      </div>

      {showUpcoming && (
        <div className="mb-4 rounded-2xl border border-line bg-surface p-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-ink">
            <Clock size={16} className="text-emerald-600 dark:text-brand-green" aria-hidden="true" />
            Próximos horários de recebimento
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            Nenhuma entrega está dentro da janela de recebimento agora. Estas são as próximas
            janelas disponíveis:
          </p>
          <ul className="mt-3 space-y-2">
            {upcoming.slice(0, 4).map((candidate) => (
              <li
                key={candidate.delivery.id}
                className="flex flex-col gap-1.5 rounded-xl bg-surface-muted px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-bold text-ink">
                    {candidate.delivery.clientName}
                    <span className="ml-2 font-medium text-ink-soft">
                      {candidate.delivery.invoiceNumber
                        ? `NF ${candidate.delivery.invoiceNumber}`
                        : 'Sem NF'}
                    </span>
                  </p>
                  <p className="mt-0.5 text-ink-soft">{candidate.windowInfo.label}</p>
                </div>
                {candidate.distanceLabel && (
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink-soft">
                    <MapPin size={12} aria-hidden="true" />
                    {candidate.distanceLabel} em linha reta
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Escolher entrega"
        description="Selecione manualmente qual entrega atender agora. A sugestão automática considera janelas, prioridade e distância estimada em linha reta."
      >
        {ranked.length === 0 ? (
          <p className="text-sm text-ink-soft">Nenhuma entrega pendente para selecionar.</p>
        ) : (
          <div className="space-y-2">
            {ranked.map((candidate, index) => {
              const { delivery } = candidate
              const isCurrent = selection.delivery?.id === delivery.id

              return (
                <div
                  key={delivery.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                    isCurrent
                      ? 'border-brand-green/50 bg-brand-green/5'
                      : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                        isCurrent
                          ? 'bg-brand-green text-brand-navy'
                          : 'bg-brand-navy text-white'
                      }`}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-ink">{delivery.clientName}</p>
                        {isCurrent && <Badge tone="success">Selecionada</Badge>}
                        {delivery.status === 'closed' && (
                          <Badge tone="warning">Cliente fechado</Badge>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                        <span className="inline-flex items-center gap-1">
                          <FileText size={12} aria-hidden="true" />
                          {delivery.invoiceNumber ? `NF ${delivery.invoiceNumber}` : 'Sem NF'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} aria-hidden="true" />
                          {candidate.windowInfo.label}
                        </span>
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} aria-hidden="true" />
                          {formatAddressShort(delivery) || 'Endereço não informado'}
                        </span>
                        <span className="font-semibold">
                          {candidate.distanceLabel
                            ? `~${candidate.distanceLabel} em linha reta`
                            : candidate.coordinates
                              ? 'Distância indisponível'
                              : 'Sem coordenadas confirmadas'}
                        </span>
                      </p>
                      {delivery.priority && (
                        <p className="mt-1 text-xs font-semibold text-ink-soft">
                          Prioridade: {delivery.priority}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    variant={isCurrent ? 'outline' : 'primary'}
                    onClick={() => handleSelect(delivery.id)}
                    disabled={isCurrent}
                    className="min-h-12 shrink-0 text-xs"
                    aria-label={`Selecionar ${delivery.clientName}`}
                  >
                    {isCurrent ? 'Selecionada' : 'Selecionar'}
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </Modal>
    </>
  )
}
