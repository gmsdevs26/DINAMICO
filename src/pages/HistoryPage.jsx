import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  History,
  PackagePlus,
  RotateCcw
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import PageLoader from '../components/ui/PageLoader'
import ProgressBar from '../components/ui/ProgressBar'
import { listCompletedLoads } from '../repositories/loadsRepository'
import { listAllDeliveries } from '../repositories/deliveriesRepository'
import { computeLoadStats } from '../services/routing/routeEngine'
import { formatDateBR, formatTimeBR } from '../utils/dates'

function HistoryStat({ label, value }) {
  return (
    <div className="rounded-lg bg-surface-muted/60 px-2.5 py-2">
      <p className="text-xs font-semibold text-ink-soft">{label}</p>
      <p className="mt-0.5 text-base font-extrabold tabular-nums tracking-tight text-ink">{value}</p>
    </div>
  )
}

export default function HistoryPage() {
  const loads = useLiveQuery(() => listCompletedLoads(), [])
  const deliveriesData = useLiveQuery(() => listAllDeliveries(), [])

  if (loads === undefined || deliveriesData === undefined) {
    return <PageLoader label="Carregando histórico..." />
  }

  const deliveriesByLoad = new Map()

  for (const delivery of deliveriesData) {
    if (!deliveriesByLoad.has(delivery.loadId)) {
      deliveriesByLoad.set(delivery.loadId, [])
    }
    deliveriesByLoad.get(delivery.loadId).push(delivery)
  }

  return (
    <>
      <PageHeader
        eyebrow="Consultas"
        title="Histórico de cargas"
        description="Consulte cargas finalizadas com horários de início e encerramento, entregas realizadas, pendências, devoluções e ocorrências."
        actions={
          loads.length > 0 ? (
            <Button as={Link} to="/cargas/nova" variant="outline" icon={PackagePlus}>
              Nova carga
            </Button>
          ) : null
        }
      />

      {loads.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            icon={History}
            title="Nenhuma carga finalizada"
            description="Quando o motorista finalizar uma carga na tela Minha rota, o resumo completo aparecerá aqui para consulta."
            action={
              <Button as={Link} to="/cargas/nova" variant="primary" icon={PackagePlus}>
                Nova carga
              </Button>
            }
            secondaryAction={
              <Button as={Link} to="/rota" variant="outline">
                Ir para minha rota
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <p className="mb-3 text-xs font-medium text-ink-soft">
            {loads.length} {loads.length === 1 ? 'carga finalizada' : 'cargas finalizadas'}
          </p>

          <div className="space-y-3">
            {loads.map((load) => {
              const deliveries = deliveriesByLoad.get(load.id) ?? []
              const stats = computeLoadStats(deliveries)

              return (
                <Card key={load.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="neutral" icon={CalendarDays}>
                          {formatDateBR(load.departureDate)}
                        </Badge>
                        <Badge tone={load.isDemo ? 'warning' : 'success'}>
                          {load.isDemo ? 'Demonstração' : 'Finalizada'}
                        </Badge>
                        {load.returnToDepot && (
                          <Badge tone="neutral">Retorna à distribuidora</Badge>
                        )}
                      </div>

                      <h2 className="mt-2 text-lg font-extrabold tracking-tight text-ink">
                        Carga {load.number}
                      </h2>
                      <p className="mt-1 text-sm text-ink-soft">
                        {load.driverName} · {load.vehicle}
                        {load.plate ? ` · ${load.plate}` : ''}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} aria-hidden="true" />
                          Início: {formatTimeBR(load.startedAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          Encerramento: {formatTimeBR(load.completedAt)}
                        </span>
                        <span>Saída prevista: {load.departureTime}</span>
                      </div>

                      <div className="mt-3 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-5">
                        <HistoryStat label="Notas" value={stats.total} />
                        <HistoryStat label="Realizadas" value={stats.delivered} />
                        <HistoryStat label="Pendências" value={stats.pending} />
                        <HistoryStat label="Devoluções" value={stats.returns} />
                        <HistoryStat label="Ocorrências" value={stats.occurrences} />
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row sm:items-end lg:w-48 lg:flex-col lg:items-stretch">
                      <div className="flex-1">
                        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-ink-soft">
                          <span>Progresso</span>
                          <span className="font-bold text-ink">{stats.progress}%</span>
                        </div>
                        <ProgressBar value={stats.progress} />
                      </div>
                      <Button
                        as={Link}
                        to={`/historico/${load.id}`}
                        variant="outline"
                        size="sm"
                        icon={ChevronRight}
                        iconPosition="right"
                        className="shrink-0"
                      >
                        Ver detalhes
                      </Button>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      <div className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Pendências incluem entregas ainda não processadas, clientes fechados e entregas puladas.
          Devoluções parciais e totais são contadas separadamente das entregas realizadas.
        </p>
      </div>
    </>
  )
}
