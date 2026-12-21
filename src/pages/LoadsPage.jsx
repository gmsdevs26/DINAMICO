import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Package,
  PackagePlus,
  Route as RouteIcon,
  RotateCcw,
  Truck
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import ProgressBar from '../components/ui/ProgressBar'
import { listAllDeliveries } from '../repositories/deliveriesRepository'
import { listAllLoads } from '../repositories/loadsRepository'
import { computeLoadStats } from '../services/routing/routeEngine'
import { formatDateBR } from '../utils/dates'

function LoadCard({ load, stats }) {
  const isActive = load.status === 'active'
  const href = isActive ? '/rota' : `/historico/${load.id}`

  return (
    <Card
      className={`p-4 sm:p-5 ${
        isActive ? 'border-brand-green/45 ring-2 ring-brand-green/10' : ''
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isActive ? 'info' : 'success'} icon={isActive ? RouteIcon : CheckCircle2}>
              {isActive ? 'Carga ativa' : 'Finalizada'}
            </Badge>
            {load.isDemo && <Badge tone="warning">Demonstração</Badge>}
          </div>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
            Carga {load.number}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
            <span>{formatDateBR(load.departureDate)}</span>
            <span className="inline-flex items-center gap-1">
              <Truck size={13} aria-hidden="true" />
              {load.vehicle}
            </span>
            {load.plate && <Badge tone="neutral">{load.plate}</Badge>}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Motorista: {load.driverName}</p>
        </div>

        <Button
          as={Link}
          to={href}
          variant={isActive ? 'primary' : 'outline'}
          icon={isActive ? RouteIcon : ChevronRight}
          iconPosition={isActive ? 'left' : 'right'}
          className="shrink-0"
        >
          {isActive ? 'Continuar carga' : 'Ver histórico'}
        </Button>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold text-ink-soft">
          <span>
            {stats.delivered} de {stats.total} concluídas
          </span>
          <span className="tabular-nums text-ink">{stats.progress}%</span>
        </div>
        <ProgressBar value={stats.progress} className="mt-1.5" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-surface-muted px-2 py-2">
          <p className="text-xs font-semibold text-ink-soft">Pendentes</p>
          <p className="mt-0.5 text-base font-extrabold text-ink">{stats.pending}</p>
        </div>
        <div className="rounded-xl bg-surface-muted px-2 py-2">
          <p className="text-xs font-semibold text-ink-soft">Devoluções</p>
          <p className="mt-0.5 text-base font-extrabold text-ink">{stats.returns}</p>
        </div>
        <div className="rounded-xl bg-surface-muted px-2 py-2">
          <p className="text-xs font-semibold text-ink-soft">Notas</p>
          <p className="mt-0.5 text-base font-extrabold text-ink">{stats.total}</p>
        </div>
      </div>
    </Card>
  )
}

export default function LoadsPage() {
  const loads = useLiveQuery(() => listAllLoads(), [])
  const deliveries = useLiveQuery(() => listAllDeliveries(), [])

  if (loads === undefined || deliveries === undefined) {
    return <PageLoader label="Carregando cargas..." />
  }

  const deliveriesByLoad = new Map()

  for (const delivery of deliveries) {
    if (!deliveriesByLoad.has(delivery.loadId)) deliveriesByLoad.set(delivery.loadId, [])
    deliveriesByLoad.get(delivery.loadId).push(delivery)
  }

  const sorted = [...loads].sort((first, second) => {
    if (first.status !== second.status) return first.status === 'active' ? -1 : 1
    return String(second.createdAt ?? '').localeCompare(String(first.createdAt ?? ''))
  })

  const activeLoads = sorted.filter((load) => load.status === 'active')
  const completedLoads = sorted.filter((load) => load.status !== 'active')

  return (
    <>
      <PageHeader
        title="Cargas"
        description="Acompanhe a carga ativa, consulte cargas finalizadas e inicie uma nova carga."
        actions={
          <Button as={Link} to="/cargas/nova" variant="primary" icon={PackagePlus}>
            Nova carga
          </Button>
        }
      />

      {loads.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={Package}
            title="Nenhuma carga cadastrada"
            description="Crie a primeira carga para adicionar notas fiscais e começar as entregas."
            action={
              <Button as={Link} to="/cargas/nova" variant="primary" icon={PackagePlus}>
                Nova carga
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <section aria-labelledby="active-loads-title">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2
                id="active-loads-title"
                className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink"
              >
                <Clock size={17} className="text-emerald-700 dark:text-brand-green" aria-hidden="true" />
                Carga ativa
              </h2>
              <span className="text-xs font-medium text-ink-soft">
                {activeLoads.length} de 1 permitida
              </span>
            </div>

            {activeLoads.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface px-4 py-5 text-sm text-ink-soft">
                Nenhuma carga ativa no momento. Você pode iniciar uma nova carga ou consultar as
                cargas finalizadas abaixo.
              </div>
            ) : (
              <div className="space-y-3">
                {activeLoads.map((load) => (
                  <LoadCard
                    key={load.id}
                    load={load}
                    stats={computeLoadStats(deliveriesByLoad.get(load.id) ?? [])}
                  />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="completed-loads-title">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2
                id="completed-loads-title"
                className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink"
              >
                <FileText size={17} className="text-ink-soft" aria-hidden="true" />
                Cargas finalizadas
              </h2>
              <span className="text-xs font-medium text-ink-soft">
                {completedLoads.length} {completedLoads.length === 1 ? 'carga' : 'cargas'}
              </span>
            </div>

            {completedLoads.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface px-4 py-5 text-sm text-ink-soft">
                As cargas finalizadas aparecerão aqui e no Histórico.
              </div>
            ) : (
              <div className="space-y-3">
                {completedLoads.map((load) => {
                  const stats = computeLoadStats(deliveriesByLoad.get(load.id) ?? [])

                  return (
                    <Card key={load.id} className="p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-extrabold text-ink">
                              Carga {load.number}
                            </h3>
                            {load.isDemo && <Badge tone="warning">Demonstração</Badge>}
                          </div>
                          <p className="mt-1 text-xs text-ink-soft">
                            {formatDateBR(load.departureDate)} · {stats.delivered} de {stats.total}{' '}
                            concluídas
                            {stats.returns > 0
                              ? ` · ${stats.returns} ${stats.returns === 1 ? 'devolução' : 'devoluções'}`
                              : ''}
                          </p>
                        </div>
                        <Button
                          as={Link}
                          to={`/historico/${load.id}`}
                          variant="outline"
                          size="sm"
                          icon={ChevronRight}
                          iconPosition="right"
                          aria-label={`Ver histórico da carga ${load.number}`}
                        >
                          Ver
                        </Button>
                      </div>
                      {stats.returns > 0 && (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                          <RotateCcw size={13} aria-hidden="true" />
                          {stats.returns}{' '}
                          {stats.returns === 1
                            ? 'devolução registrada'
                            : 'devoluções registradas'}
                        </p>
                      )}
                    </Card>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
