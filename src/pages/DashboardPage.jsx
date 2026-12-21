import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  MapPin,
  Navigation,
  PackagePlus,
  RotateCcw,
  Route as RouteIcon,
  Sparkles,
  Truck
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import ProgressBar from '../components/ui/ProgressBar'
import { useToast } from '../components/ui/ToastProvider'
import useActiveLoad from '../hooks/useActiveLoad'
import { useSettings } from '../hooks/useSettings'
import { listDeliveriesByLoad } from '../repositories/deliveriesRepository'
import { openGoogleMaps } from '../services/navigation/googleMaps'
import { computeLoadStats, findNextStop, buildStops } from '../services/routing/routeEngine'
import { seedDemoData } from '../services/storage/demoData'
import { formatAddressShort } from '../utils/address'
import { formatLongDateBR, getGreeting } from '../utils/dates'
import { formatWindow } from '../utils/deliveryWindows'

function StatTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted/50 p-3">
      <div className="flex items-center gap-2 text-ink-soft">
        <Icon size={15} aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-1.5 text-xl font-extrabold tracking-tight text-ink">{value}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { settings } = useSettings()
  const { activeLoad, loading: activeLoading } = useActiveLoad()
  const deliveriesData = useLiveQuery(
    () => (activeLoad?.id ? listDeliveriesByLoad(activeLoad.id) : undefined),
    [activeLoad?.id]
  )
  const toast = useToast()
  const [seeding, setSeeding] = useState(false)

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

  const deliveries = deliveriesData ?? []
  const stats = computeLoadStats(deliveries)
  const stops = buildStops(deliveries)
  const nextStop = findNextStop(stops)

  function handleOpenMaps() {
    try {
      openGoogleMaps(nextStop.deliveries[0])
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível abrir a navegação.')
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Painel do motorista"
        title={`${greeting}, ${driverName}.`}
        description={todayLabel}
        actions={
          <>
            <Button as={Link} to="/cargas/nova" variant="primary" icon={PackagePlus}>
              Nova carga
            </Button>
            <Button as={Link} to="/rota" variant="secondary" icon={RouteIcon}>
              Continuar carga
            </Button>
          </>
        }
      />

      {activeLoad.isDemo && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-brand-orange/30 bg-brand-orange/10 p-4">
          <Info size={19} className="mt-0.5 shrink-0 text-amber-700 dark:text-brand-orange" />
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

      <div className="space-y-4">
        <Card className="overflow-hidden">
          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="info" icon={RouteIcon}>
                    Carga ativa
                  </Badge>
                  <Badge tone="neutral" icon={FileText}>
                    {activeLoad.number}
                  </Badge>
                  {activeLoad.isDemo && <Badge tone="warning">Demonstração</Badge>}
                </div>

                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                  Carga {activeLoad.number}
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {activeLoad.driverName} · {activeLoad.vehicle}
                  {activeLoad.plate ? ` · ${activeLoad.plate}` : ''}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  Saída prevista às {activeLoad.departureTime} · Origem: {activeLoad.originAddress}
                </p>
              </div>

              <div className="w-full shrink-0 lg:w-80">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
                      Progresso
                    </p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
                      {stats.progress}%
                    </p>
                  </div>
                  <p className="text-xs font-medium text-ink-soft">
                    {stats.delivered} de {stats.total} concluídas
                  </p>
                </div>
                <ProgressBar value={stats.progress} className="mt-2" />
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  A barra considera apenas entregas concluídas. Devoluções são contabilizadas
                  separadamente.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <StatTile icon={FileText} label="Notas fiscais" value={stats.total} />
              <StatTile icon={MapPin} label="Paradas" value={stats.stops} />
              <StatTile icon={CheckCircle2} label="Concluídas" value={stats.delivered} />
              <StatTile icon={Clock} label="Pendentes" value={stats.pending} />
              <StatTile icon={RotateCcw} label="Devoluções" value={stats.returns} />
              <StatTile icon={AlertTriangle} label="Ocorrências" value={stats.occurrences} />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-brand-green">
                Próxima entrega
              </p>

              {nextStop ? (
                <>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-sm font-extrabold text-white">
                      {nextStop.sequence}
                    </span>
                    <h2 className="text-lg font-extrabold tracking-tight text-ink">
                      {nextStop.clientName}
                    </h2>
                    {nextStop.totalNotes > 1 && (
                      <Badge tone="info">{nextStop.totalNotes} notas</Badge>
                    )}
                  </div>
                  <p className="mt-2 flex items-start gap-1.5 text-sm leading-relaxed text-ink-soft">
                    <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    {formatAddressShort(nextStop.address)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} aria-hidden="true" />
                      {formatWindow(nextStop.windowStart, nextStop.windowEnd)}
                    </span>
                    {nextStop.deliveries.some((delivery) => delivery.invoiceNumber) && (
                      <span>
                        NF{' '}
                        {nextStop.deliveries
                          .map((delivery) => delivery.invoiceNumber)
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    )}
                  </div>
                  {nextStop.deliveries[0]?.notes && (
                    <p className="mt-2 max-w-2xl rounded-lg bg-surface-muted px-3 py-2 text-xs leading-relaxed text-ink-soft">
                      {nextStop.deliveries[0].notes}
                    </p>
                  )}
                </>
              ) : (
                <div className="mt-2 flex items-start gap-3 rounded-xl bg-brand-green/10 p-3.5">
                  <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-600 dark:text-brand-green" />
                  <div>
                    <p className="text-sm font-bold text-ink">Todas as entregas foram processadas</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                      Revise a rota para conferir devoluções, ocorrências e pendências antes de
                      finalizar a carga.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:min-w-52">
              {nextStop && (
                <Button variant="primary" icon={Navigation} onClick={handleOpenMaps}>
                  Abrir no Google Maps
                </Button>
              )}
              <Button as={Link} to="/rota" variant={nextStop ? 'outline' : 'primary'} icon={RouteIcon}>
                Ver minha rota
              </Button>
            </div>
          </div>
        </Card>

        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-4 text-xs leading-relaxed text-ink-soft">
          <Truck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            O Google Maps convencional pode não considerar restrições de caminhões. Confirme
            altura, largura e condições de acesso antes de seguir.
          </p>
        </div>
      </div>
    </>
  )
}
