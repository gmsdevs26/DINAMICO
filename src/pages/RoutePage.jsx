import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Layers,
  ListOrdered,
  MapPin,
  RotateCcw,
  Route as RouteIcon,
  Truck,
  Undo2
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import ProgressBar from '../components/ui/ProgressBar'
import { useToast } from '../components/ui/ToastProvider'
import DeliveryFocusCard from '../components/deliveries/DeliveryFocusCard'
import DeliveryForm from '../components/deliveries/DeliveryForm'
import NextDeliveryPanel from '../components/deliveries/NextDeliveryPanel'
import OccurrenceDialog from '../components/deliveries/OccurrenceDialog'
import StopCard from '../components/deliveries/StopCard'
import useDeliveryActions from '../hooks/useDeliveryActions'
import useNextDelivery from '../hooks/useNextDelivery'
import { listClients } from '../repositories/clientsRepository'
import {
  deleteDelivery,
  listDeliveriesByLoad,
  reorderDeliveries,
  undoLastEvent,
  updateDelivery
} from '../repositories/deliveriesRepository'
import { getLatestEvent } from '../repositories/eventsRepository'
import { getActiveLoad, finalizeLoad, getLoad } from '../repositories/loadsRepository'
import { openGoogleMaps } from '../services/navigation/googleMaps'
import {
  buildStops,
  computeLoadStats,
  sortDeliveriesForRoute
} from '../services/routing/routeEngine'
import { formatDateBR, formatDateTimeBR } from '../utils/dates'

function SummaryTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted/50 p-3">
      <div className="flex items-center gap-2 text-ink-soft">
        <Icon size={15} aria-hidden="true" />
        <span className="text-xs font-semibold">{label}</span>
      </div>
      <p className="mt-1.5 text-xl font-extrabold tracking-tight text-ink">{value}</p>
    </div>
  )
}

export default function RoutePage() {
  const { loadId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const load = useLiveQuery(
    () => (loadId ? getLoad(loadId) : getActiveLoad()),
    [loadId]
  )
  const deliveriesData = useLiveQuery(
    () => (load?.id ? listDeliveriesByLoad(load.id) : undefined),
    [load?.id]
  )
  const latestEvent = useLiveQuery(
    () => (load?.id ? getLatestEvent(load.id) : undefined),
    [load?.id]
  )
  const clientsData = useLiveQuery(() => listClients(), [])

  const [editingDelivery, setEditingDelivery] = useState(null)
  const [finalizeOpen, setFinalizeOpen] = useState(false)
  const [finalizing, setFinalizing] = useState(false)
  const [undoing, setUndoing] = useState(false)
  const [sorting, setSorting] = useState(false)

  const isReadOnly = load?.status === 'completed'
  const next = useNextDelivery(deliveriesData ?? [], {
    clients: clientsData ?? [],
    autoRequestLocation: Boolean(load) && !isReadOnly
  })
  const actions = useDeliveryActions(load?.id, {
    onStatusApplied: () => next.clearManual()
  })

  if (
    load === undefined ||
    (load && (deliveriesData === undefined || latestEvent === undefined))
  ) {
    return <PageLoader label="Carregando a rota..." />
  }

  if (!load) {
    const isSpecificLoad = Boolean(loadId)

    return (
      <>
        <PageHeader
          eyebrow="Minha rota"
          title={isSpecificLoad ? 'Carga não encontrada' : 'Minha rota'}
          description={
            isSpecificLoad
              ? 'A carga solicitada não existe mais ou foi removida deste dispositivo.'
              : 'A rota da carga ativa aparece aqui, com todas as paradas e situações das entregas.'
          }
        />
        <EmptyState
          icon={isSpecificLoad ? FileText : RouteIcon}
          title={isSpecificLoad ? 'Carga indisponível' : 'Nenhuma carga ativa'}
          description={
            isSpecificLoad
              ? 'Volte ao histórico para escolher outra carga.'
              : 'Crie uma nova carga para começar a organizar as entregas do dia.'
          }
          action={
            isSpecificLoad ? (
              <Button as={Link} to="/historico" variant="primary" icon={ArrowLeft}>
                Voltar ao histórico
              </Button>
            ) : (
              <Button as={Link} to="/cargas/nova" variant="primary" icon={RouteIcon}>
                Nova carga
              </Button>
            )
          }
          secondaryAction={
            !isSpecificLoad ? (
              <Button as={Link} to="/clientes" variant="outline">
                Ver clientes
              </Button>
            ) : null
          }
        />
      </>
    )
  }

  const deliveries = deliveriesData ?? []
  const stats = computeLoadStats(deliveries)
  const stops = buildStops(deliveries)
  const readOnly = load.status === 'completed'
  const pendingForFinalize = stats.pending
  const nextDelivery = next.selection.delivery
  const nextDeliveryStop = next.stop

  function handleOpenMaps(target) {
    const delivery = target?.deliveries ? target.deliveries[0] : target
    openGoogleMaps(delivery)
  }

  async function handleUpdateDelivery(payload, delivery) {
    await updateDelivery(delivery.id, payload)
    toast.success('Entrega atualizada.')
  }

  async function handleDeleteDelivery(delivery) {
    await deleteDelivery(delivery.id)
    toast.success('Entrega excluída da carga.')
  }

  async function handleUndo() {
    setUndoing(true)

    try {
      const result = await undoLastEvent(load.id)

      if (!result) {
        toast.info('Nenhuma alteração para desfazer.')
        return
      }

      next.clearManual()
      toast.success(`Última alteração desfeita: ${result.label}.`)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível desfazer a alteração.')
    } finally {
      setUndoing(false)
    }
  }

  async function handleSortByTime() {
    if (deliveries.length < 2) return

    setSorting(true)

    try {
      const ordered = sortDeliveriesForRoute(deliveries)
      await reorderDeliveries(
        load.id,
        ordered.map((delivery) => delivery.id)
      )
      next.clearManual()
      toast.success('Paradas ordenadas pelo início do horário de recebimento.')
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível ordenar as paradas.')
    } finally {
      setSorting(false)
    }
  }

  async function handleMoveStop(stop, direction) {
    const index = stops.findIndex((item) => item.id === stop.id)
    const targetIndex = index + (direction === 'up' ? -1 : 1)

    if (index < 0 || targetIndex < 0 || targetIndex >= stops.length) return

    try {
      const reordered = [...stops]
      const [moved] = reordered.splice(index, 1)
      reordered.splice(targetIndex, 0, moved)

      await reorderDeliveries(
        load.id,
        reordered.flatMap((item) => item.deliveries.map((delivery) => delivery.id))
      )
      next.clearManual()
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível mover a parada.')
    }
  }

  async function handleFinalize() {
    if (pendingForFinalize > 0) {
      toast.error(
        `Ainda existem ${pendingForFinalize} entrega(s) pendente(s). Resolva todas antes de finalizar a carga.`
      )
      setFinalizeOpen(false)
      return
    }

    setFinalizing(true)

    try {
      await finalizeLoad(load.id)
      toast.success('Carga finalizada e enviada para o histórico.')
      setFinalizeOpen(false)
      navigate(`/historico/${load.id}`)
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível finalizar a carga.')
    } finally {
      setFinalizing(false)
    }
  }

  function handleFinalizeOpen() {
    if (pendingForFinalize > 0) {
      toast.error(
        `Ainda existem ${pendingForFinalize} entrega(s) pendente(s). Resolva todas antes de finalizar a carga.`
      )
      return
    }

    setFinalizeOpen(true)
  }

  return (
    <>
      <PageHeader
        eyebrow={readOnly ? 'Histórico da carga' : 'Carga em andamento'}
        title={`Carga ${load.number}`}
        description={`${formatDateBR(load.departureDate)} · Saída prevista ${load.departureTime} · ${load.driverName}`}
        actions={
          readOnly ? (
            <Button as={Link} to="/historico" variant="outline" icon={ArrowLeft}>
              Voltar ao histórico
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                icon={ListOrdered}
                onClick={handleSortByTime}
                loading={sorting}
                disabled={deliveries.length < 2 || sorting}
              >
                Ordenar por horário
              </Button>
              <Button
                variant="secondary"
                icon={CheckCircle2}
                onClick={handleFinalizeOpen}
                disabled={pendingForFinalize > 0 || finalizing}
                title={
                  pendingForFinalize > 0
                    ? 'Resolva as entregas pendentes antes de finalizar'
                    : 'Finalizar carga'
                }
              >
                Finalizar carga
              </Button>
            </>
          )
        }
      />

      <div className="space-y-4">
        {load.isDemo && (
          <div className="flex items-start gap-3 rounded-2xl border border-brand-orange/30 bg-brand-orange/10 p-4">
            <Info
              size={19}
              className="mt-0.5 shrink-0 text-amber-700 dark:text-brand-orange"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-brand-orange">
                Modo demonstração
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/80">
                Esta carga e seus clientes são fictícios. Use os dados para explorar o aplicativo
                sem risco de misturar com a operação real.
              </p>
            </div>
          </div>
        )}

        {readOnly && (
          <div className="flex items-start gap-3 rounded-2xl border border-brand-green/30 bg-brand-green/10 p-4">
            <CheckCircle2
              size={19}
              className="mt-0.5 shrink-0 text-emerald-700 dark:text-brand-green"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-emerald-900 dark:text-brand-green">
                Carga finalizada
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800 dark:text-emerald-200/80">
                Encerrada em {formatDateTimeBR(load.completedAt)}. Esta visualização é somente
                leitura; as situações das entregas permanecem disponíveis para consulta.
              </p>
            </div>
          </div>
        )}

        {!readOnly && deliveries.length > 0 && pendingForFinalize > 0 && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-brand-orange/30 bg-brand-orange/10 p-4"
          >
            <AlertTriangle
              size={19}
              className="mt-0.5 shrink-0 text-amber-700 dark:text-brand-orange"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-brand-orange">
                Finalização bloqueada por pendências
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/80">
                Ainda existem {pendingForFinalize} entrega(s) pendente(s). A carga só pode ser
                finalizada quando todas as entregas estiverem confirmadas ou registradas como
                devolução.
              </p>
            </div>
          </div>
        )}

        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink-soft">Resumo da carga</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={readOnly ? 'success' : 'info'}>
                  {readOnly ? 'Finalizada' : 'Em andamento'}
                </Badge>
                {load.isDemo && <Badge tone="warning">Demonstração</Badge>}
                <Badge tone="neutral" icon={Truck}>
                  {load.vehicle}
                </Badge>
                {load.plate && <Badge tone="neutral">{load.plate}</Badge>}
                {load.returnToDepot && <Badge tone="neutral">Retorna à distribuidora</Badge>}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                Origem: {load.originAddress}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                Registro iniciado em {formatDateTimeBR(load.startedAt)}
                {load.completedAt ? ` · Encerrado em ${formatDateTimeBR(load.completedAt)}` : ''}
              </p>
            </div>

            <div className="w-full shrink-0 sm:w-72">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-ink-soft">Progresso das entregas</span>
                <span className="font-extrabold text-ink">{stats.progress}%</span>
              </div>
              <ProgressBar value={stats.progress} className="mt-2" />
              <p className="mt-2 text-xs text-ink-soft">
                {stats.delivered} de {stats.total} entregas concluídas
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <SummaryTile icon={FileText} label="Notas" value={stats.total} />
            <SummaryTile icon={MapPin} label="Paradas" value={stats.stops} />
            <SummaryTile icon={CheckCircle2} label="Concluídas" value={stats.delivered} />
            <SummaryTile icon={Clock} label="Pendentes" value={stats.pending} />
            <SummaryTile icon={RotateCcw} label="Devoluções" value={stats.returns} />
            <SummaryTile icon={AlertTriangle} label="Ocorrências" value={stats.occurrences} />
          </div>
        </Card>

        {!readOnly && deliveries.length > 0 && (
          <div>
            {nextDelivery ? (
              <>
                <NextDeliveryPanel
                  selection={next.selection}
                  location={next.location}
                  onSelectDelivery={next.selectDelivery}
                  manualDeliveryId={next.manualDeliveryId}
                />
                <DeliveryFocusCard
                  delivery={nextDelivery}
                  stop={nextDeliveryStop}
                  selection={next.selection}
                  onOpenMaps={handleOpenMaps}
                  onStatusAction={actions.handleDeliveryStatus}
                  onOccurrence={actions.handleDeliveryOccurrence}
                  onEdit={setEditingDelivery}
                />
              </>
            ) : (
              <Card className="p-5">
                <div className="flex items-start gap-3 rounded-xl bg-brand-green/10 p-3.5">
                  <CheckCircle2
                    size={19}
                    className="mt-0.5 shrink-0 text-emerald-600 dark:text-brand-green"
                  />
                  <div>
                    <p className="text-sm font-bold text-ink">Todas as entregas foram processadas</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                      As entregas realizadas permanecem no histórico e na lista de paradas abaixo.
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}

        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-ink-soft">
            <Clock size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              {latestEvent
                ? `Última alteração: ${latestEvent.label} · ${formatDateTimeBR(latestEvent.createdAt)}`
                : 'Nenhuma alteração de situação registrada nesta carga.'}
            </p>
          </div>
          {!readOnly && (
            <Button
              variant="outline"
              size="sm"
              icon={Undo2}
              onClick={handleUndo}
              loading={undoing}
              disabled={!latestEvent || undoing}
              className="shrink-0"
            >
              Desfazer última ação
            </Button>
          )}
        </Card>

        <div className="flex items-start gap-3 rounded-2xl border border-brand-orange/25 bg-brand-orange/10 p-4">
          <Truck
            size={19}
            className="mt-0.5 shrink-0 text-amber-700 dark:text-brand-orange"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-bold text-amber-900 dark:text-brand-orange">
              Navegação pelo Google Maps
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/80">
              A navegação abre uma parada por vez, priorizando coordenadas confirmadas e usando o
              endereço completo quando não há coordenadas. O Google Maps convencional pode não
              considerar restrições específicas de caminhões, altura, largura ou acesso. Confirme
              as condições da via antes de seguir.
            </p>
          </div>
        </div>
      </div>

      <div className="mb-3 mt-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">Paradas</h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            {stops.length} parada(s) · {deliveries.length} nota(s) fiscal(is)
          </p>
        </div>
        {nextDeliveryStop && (
          <p className="text-xs font-medium text-ink-soft">
            Próxima parada: #{nextDeliveryStop.sequence} · {nextDeliveryStop.clientName}
          </p>
        )}
      </div>

      <p className="mb-4 flex items-start gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
        <Layers size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        Notas do mesmo endereço com horários compatíveis aparecem juntas na mesma parada.
        Endereços diferentes nunca são agrupados automaticamente.
      </p>

      {stops.length === 0 ? (
        <EmptyState
          icon={RouteIcon}
          title="Nenhuma parada cadastrada"
          description="Esta carga ainda não possui entregas. Cadastre um cliente na carga ativa pela tela de clientes."
          action={
            <Button as={Link} to="/clientes" variant="primary">
              Ir para clientes
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {stops.map((stop, index) => (
            <StopCard
              key={stop.id}
              stop={stop}
              readOnly={readOnly}
              isNext={nextDeliveryStop?.id === stop.id}
              canMoveUp={index > 0}
              canMoveDown={index < stops.length - 1}
              onOpenMaps={handleOpenMaps}
              onStatusAction={actions.handleStopStatus}
              onOccurrence={actions.handleStopOccurrence}
              onEditDelivery={setEditingDelivery}
              onMoveUp={() => handleMoveStop(stop, 'up')}
              onMoveDown={() => handleMoveStop(stop, 'down')}
            />
          ))}
        </div>
      )}

      <div className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          A seleção automática estima distâncias apenas em linha reta (Haversine) e prioriza
          janelas de recebimento, prioridade e distância. Ela não calcula trânsito nem rotas por
          via; a ordenação manual continua disponível.
        </p>
      </div>

      <DeliveryForm
        open={Boolean(editingDelivery)}
        onClose={() => setEditingDelivery(null)}
        onSave={handleUpdateDelivery}
        onDelete={handleDeleteDelivery}
        delivery={editingDelivery}
      />

      <OccurrenceDialog
        modal={actions.occurrenceModal}
        text={actions.occurrenceText}
        reason={actions.occurrenceReason}
        saving={actions.occurrenceSaving}
        onTextChange={actions.setOccurrenceText}
        onReasonChange={actions.setOccurrenceReason}
        onClose={actions.closeOccurrence}
        onSave={actions.handleStatusSave}
      />

      <ConfirmDialog
        open={finalizeOpen && pendingForFinalize === 0}
        onClose={() => {
          if (!finalizing) setFinalizeOpen(false)
        }}
        onConfirm={handleFinalize}
        title="Finalizar esta carga?"
        description="Todas as entregas foram processadas. A carga será movida para o histórico."
        confirmLabel="Finalizar carga"
        tone="primary"
        loading={finalizing}
      >
        <p className="text-sm leading-relaxed text-ink-soft">
          Depois de finalizada, a carga não poderá receber novas alterações de situação. O resumo
          ficará disponível no histórico.
        </p>
      </ConfirmDialog>
    </>
  )
}
