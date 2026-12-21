import { Link } from 'react-router-dom'
import {
  ChevronRight,
  History,
  Info,
  Moon,
  Package,
  Route as RouteIcon,
  Settings,
  ShieldCheck,
  Sun,
  Truck,
  UserRound,
  Users
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { APP_VERSION } from '../constants/app'
import useActiveLoad from '../hooks/useActiveLoad'
import { useSettings } from '../hooks/useSettings'

function HubLink({ to, icon: Icon, title, description }) {
  return (
    <Link
      to={to}
      className="group flex min-h-20 items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 transition hover:border-brand-green/40 hover:bg-surface-muted/50"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-navy text-brand-green">
        <Icon size={21} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">{description}</span>
      </span>
      <ChevronRight
        size={18}
        className="shrink-0 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-ink"
        aria-hidden="true"
      />
    </Link>
  )
}

function initialsFor(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!parts.length) return 'M'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function ProfilePage() {
  const { settings, toggleTheme } = useSettings()
  const { activeLoad } = useActiveLoad()
  const driverName = String(activeLoad?.driverName || settings.driverName || '').trim() || 'Motorista'
  const vehicle = activeLoad?.vehicle || settings.vehicle || 'Veículo não configurado'
  const plate = activeLoad?.plate || settings.plate || ''
  const isDark = settings.theme === 'dark'

  return (
    <>
      <PageHeader
        title="Perfil"
        description="Seus dados de trabalho, preferências e atalhos para as demais áreas do DINAMICO."
      />

      <div className="space-y-4">
        <section
          aria-label="Dados do motorista"
          className="relative overflow-hidden rounded-3xl bg-brand-navy p-5 text-white shadow-[0_24px_60px_-32px_rgba(11,18,32,0.85)] sm:p-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-green/20 blur-3xl"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-green text-xl font-extrabold text-brand-navy">
              {initialsFor(driverName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-wide text-brand-green">Motorista</p>
              <h2 className="mt-0.5 text-2xl font-extrabold leading-tight tracking-tight text-white">
                {driverName}
              </h2>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Truck size={15} aria-hidden="true" />
                  {vehicle}
                </span>
                {plate && (
                  <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-xs font-semibold tracking-wide text-slate-100">
                    {plate}
                  </span>
                )}
              </p>
            </div>
            {activeLoad && (
              <div className="shrink-0">
                <Badge tone="info">Carga ativa: {activeLoad.number}</Badge>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="profile-shortcuts">
          <h2
            id="profile-shortcuts"
            className="mb-3 text-base font-extrabold tracking-tight text-ink"
          >
            Acesso rápido
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <HubLink
              to="/rota"
              icon={RouteIcon}
              title="Minha rota"
              description="Paradas, situações das notas e finalização da carga."
            />
            <HubLink
              to="/cargas"
              icon={Package}
              title="Cargas"
              description="Carga ativa, cargas finalizadas e nova carga."
            />
            <HubLink
              to="/historico"
              icon={History}
              title="Histórico"
              description="Consulte cargas encerradas e seus resumos."
            />
            <HubLink
              to="/clientes"
              icon={Users}
              title="Clientes"
              description="Cadastre e consulte clientes, endereços e horários."
            />
            <HubLink
              to="/configuracoes"
              icon={Settings}
              title="Configurações"
              description="Motorista, veículo, janelas de recebimento, backup e demo."
            />
          </div>
        </section>

        <section aria-labelledby="profile-preferences">
          <h2
            id="profile-preferences"
            className="mb-3 text-base font-extrabold tracking-tight text-ink"
          >
            Aparência e dados
          </h2>
          <Card className="divide-y divide-line">
            <div className="flex items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-ink-soft">
                  {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">Tema {isDark ? 'escuro' : 'claro'}</p>
                  <p className="text-xs text-ink-soft">Alterne a aparência do aplicativo.</p>
                </div>
              </div>
              <Button
                variant="outline"
                icon={isDark ? Sun : Moon}
                onClick={() => toggleTheme().catch(() => {})}
                className="shrink-0 text-xs"
              >
                {isDark ? 'Tema claro' : 'Tema escuro'}
              </Button>
            </div>
            <div className="flex items-start gap-3 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-ink-soft">
                <ShieldCheck size={19} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Dados somente neste dispositivo</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  Clientes, cargas, entregas e histórico ficam no armazenamento local do
                  navegador. Faça backup em Configurações antes de trocar de aparelho.
                </p>
              </div>
            </div>
          </Card>
        </section>

        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-4 text-xs leading-relaxed text-ink-soft">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="flex items-center gap-1.5">
            <UserRound size={14} aria-hidden="true" />
            DINAMICO v{APP_VERSION} · uso local, sem conta online ou senha.
          </p>
        </div>
      </div>
    </>
  )
}
