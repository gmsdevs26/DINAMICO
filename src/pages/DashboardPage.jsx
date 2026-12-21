import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  CheckCircle2,
  Clock,
  Info,
  PackagePlus,
  Route as RouteIcon,
  Sparkles,
  Truck,
  Undo2
} from 'lucide-react'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import ProgressBar from '../components/ui/ProgressBar'
import { useToast } from '../components/ui/ToastProvider'
import DeliveryFocusCard from '../components/deliveries/DeliveryFocusCard'
import DeliveryForm from '../components/deliveries/DeliveryForm'
import NextDeliveryPanel from '../components/deliveries/NextDeliveryPanel'
import OccurrenceDialog from '../components/deliveries/OccurrenceDialog'
import useActiveLoad from '../hooks/useActiveLoad'
import useDeliveryActions from '../hooks/useDeliveryActions'
import useNextDelivery from '../hooks/useNextDelivery'
import { useSettings } from '../hooks/useSettings'
import { getLatestEvent } from '../repositories/eventsRepository'
import { listClients } from '../repositories/clientsRepository'
import {
  deleteDelivery,
  listDeliveriesByLoad,
  undoLastEvent,
  updateDelivery
} from '../repositories/deliveriesRepository'
import { openGoogleMaps } from '../services/navigation/googleMaps'
import { computeLoadStats } from '../services/routing/routeEngine'
import { seedDemoData } from '../services/storage/demoData'
import { formatLongDateBR, getGreeting } from '../utils/dates'

function HeroStat({ label, value, accent = false }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
      <p className="text-xs font-semibold text-slate-300">{label}</p>
      <p
        className={`mt-0.5 text-xl font-extrabold tabular-nums tracking-tight ${
          accent ? 'text-brand-green' : 'text-white'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

export default function DashboardPage() {
  const { settings } = useSettings()
  const { activeLoad, loading: activeLoading } = useActiveLoad()
  const deliveriesData = useLiveQuery(
    () => (activeLoad?.id ? listDeliveriesByLoad(activeLoad.id) : []),
    [activeLoad?.id]
  )
  const clientsData = useLiveQuery(() => listClients(), [])
  const latestEvent = useLiveQuery(
    () => (activeLoad?.id ? getLatestEvent(activeLoad.id) : undefined),
    [activeLoad?.id]
  )
  const toast = useToast()
  const [seeding, setSeeding] = useState(false)
  const [undoing, setUndoing] = useState(false)
  const [editingDelivery, setEditingDelivery] = useState(null)

  const deliveries = deliveriesData ?? []
  const clients = clientsData ?? []
  const next = useNextDelivery(deliveries, {
    clients,
    autoRequestLocation: Boolean(activeLoad)
  })
  const actions = useDeliveryActions(activeLoad?.id, {
    onStatusApplied: () => next.clearManual()
  })

  const driverName =
    String(activeLoad?.driverName || settings.driverName || '').trim() || 'motorista'
  const greeting = getGreeting()
  const todayLabel = formatLongDateBR(new Date())

  if (activeLoading || (activeLoad && deliveriesData === undefined)) {
    return <PageLoader label="Carregando o painel..." />
  }

  async function handleSeedDemo() {
    setSeeding(true)

    try {
      const result = await seedDemoData()
      toast.success(
        `Demonstração carregada com ${result.deliveries} notas fictícias e ${result.clients} clientes.`
      )
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível carregar a demonstração.')
    } finally {
      setSeeding(false)
    }
  }

  if (!activeLoad) {
    return (
      <>
        <PageHeader
          eyebrow="Painel do motorista"
          title={`${greeting}, ${driverName}.`}
          description={todayLabel}
          actions={
            <Button as={Link} to="/cargas/nova" variant="primary" icon={PackagePlus}>
              Nova carga
            </Button>
          }
        />

        <Card className="p-5 sm:p-6">
          <EmptyState
            icon={Truck}
            title="Nenhuma carga ativa"
            description="Crie uma carga para cadastrar notas fiscais, organizar paradas e iniciar as entregas. O modo demonstração adiciona 30 notas fictícias para você explorar o aplicativo com segurança."
            action={
              <Button as={Link} to="/cargas/nova" variant="primary" icon={PackagePlus}>
                Criar primeira carga
              </Button>
            }
            secondaryAction={
              <Button
                variant="outline"
                icon={Sparkles}
                onClick={handleSeedDemo}
                loading={seeding}
              >
                Carregar demonstração
              </Button>
            }
          />
        </Card>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-4 text-xs leading-relaxed text-ink-soft">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            Os dados ficam armazenados apenas neste dispositivo, no navegador. Nenhum documento
            fiscal real é necessário para testar o DINAMICO.
          </p>
        </div>
      </>
    )
  }

  const stats = computeLoadStats(deliveries)
  const nextDelivery = next.selection.delivery
  const nextStop = next.stop

  function handleOpenMaps(delivery) {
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
      const result = await undoLastEvent(activeLoad.id)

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

  return (
    <>
      <PageHeader
        eyebrow="Painel do motorista"
        title={`${greeting}, ${driverName}.`}
        description={todayLabel}
        actions={
          <Button as={Link} to="/rota" variant="outline" icon={RouteIcon}>
            Minha rota
          </Button>
        }
      />

      {activeLoad.isDemo && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-brand-orange/30 bg-brand-orange/10 p-4">
          <Info
            size={19}
            className="mt-0.5 shrink-0 text-amber-700 dark:text-brand-orange"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-bold text-amber-900 dark:text-brand-orange">
              Modo demonstração ativo
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/80">
              A carga exibida usa somente dados fictícios. Nada aqui representa uma operação real.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <section
          aria-label={`Progresso da carga ${activeLoad.number}`}
          className="relative overflow-hidden rounded-3xl bg-brand-navy p-5 text-white shadow-[0_24px_60px_-32px_rgba(11,18,32,0.85)] sm:p-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-green/20 blur-3xl"
          />
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wide text-brand-green">Carga ativa</p>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                  Carga {activeLoad.number}
                </h2>
                <div className="mt-2 space-y-1 text-sm font-medium text-slate-200">
                  <p>{activeLoad.driverName || driverName}</p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Truck size={15} aria-hidden="true" />
                      {activeLoad.vehicle}
                    </span>
                    {activeLoad.plate && (
                      <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-xs font-semibold tracking-wide text-slate-100">
                        {activeLoad.plate}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-right">
                <p className="text-3xl font-extrabold tabular-nums leading-none tracking-tight text-white">
                  {stats.progress}%
                </p>
                <p className="mt-1.5 text-xs font-semibold text-slate-300">
                  {stats.delivered} de {stats.total} concluídas
                </p>
              </div>
            </div>

            <ProgressBar value={stats.progress} className="relative mt-5" />

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <HeroStat label="Concluídas" value={stats.delivered} accent />
              <HeroStat label="Pendentes" value={stats.pending} />
              <HeroStat label="Devoluções" value={stats.returns} />
              <HeroStat label="Total de notas" value={stats.total} />
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              Saída prevista às {activeLoad.departureTime} · Origem: {activeLoad.originAddress}. A
              barra considera apenas entregas confirmadas; devoluções são contabilizadas
              separadamente.
            </p>
          </div>
        </section>

        {deliveries.length === 0 ? (
          <Card className="p-5">
            <EmptyState
              icon={Truck}
              title="Nenhuma entrega cadastrada"
              description="Cadastre clientes e notas fiscais para montar as paradas desta carga."
              action={
                <Button as={Link} to="/clientes" variant="primary" icon={PackagePlus}>
                  Cadastrar clientes
                </Button>
              }
              secondaryAction={
                <Button as={Link} to="/rota" variant="outline" icon={RouteIcon}>
                  Ver minha rota
                </Button>
              }
            />
          </Card>
        ) : nextDelivery ? (
          <>
            <NextDeliveryPanel
              selection={next.selection}
              location={next.location}
              onSelectDelivery={next.selectDelivery}
              manualDeliveryId={next.manualDeliveryId}
            />

            <DeliveryFocusCard
              delivery={nextDelivery}
              stop={nextStop}
              selection={next.selection}
              onOpenMaps={handleOpenMaps}
              onStatusAction={actions.handleDeliveryStatus}
              onOccurrence={actions.handleDeliveryOccurrence}
              onEdit={setEditingDelivery}
            />
          </>
        ) : (
          <Card className="p-5">
            <div className="flex items-start gap-3 rounded-xl bg-brand-green/10 p-4">
              <CheckCircle2
                size={20}
                className="mt-0.5 shrink-0 text-emerald-700 dark:text-brand-green"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-ink">Todas as entregas foram processadas</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  As entregas realizadas permanecem no histórico e na lista de paradas. Revise
                  devoluções e ocorrências na rota antes de finalizar a carga.
                </p>
              </div>
            </div>
            <Button
              as={Link}
              to="/rota"
              variant="secondary"
              icon={RouteIcon}
              className="mt-4 w-full sm:w-auto"
            >
              Revisar minha rota
            </Button>
          </Card>
        )}

        {deliveries.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-soft">
              <Clock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                {latestEvent
                  ? `Última ação: ${latestEvent.label}. Você pode desfazê-la para corrigir a situação.`
                  : 'As ações desta carga ficam registradas para consulta e desfazer.'}
              </p>
            </div>
            <Button
              variant="outline"
              icon={Undo2}
              onClick={handleUndo}
              loading={undoing}
              disabled={!latestEvent || undoing}
              className="shrink-0"
            >
              Desfazer última ação
            </Button>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-4 text-xs leading-relaxed text-ink-soft">
          <Truck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            A navegação abre uma parada por vez no Google Maps. O aplicativo é gratuito e não
            considera restrições de caminhões; confirme altura, largura e condições de acesso.
          </p>
        </div>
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
    </>
  )
}
