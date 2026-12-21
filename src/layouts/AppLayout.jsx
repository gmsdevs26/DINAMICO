import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  History,
  LayoutDashboard,
  Moon,
  PackagePlus,
  Route,
  Settings,
  Sun,
  Users
} from 'lucide-react'
import Logo from '../components/Logo'
import { APP_VERSION } from '../constants/app'
import { useSettings } from '../hooks/useSettings'

const NAV_ITEMS = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/cargas/nova', label: 'Nova carga', icon: PackagePlus },
  { to: '/rota', label: 'Minha rota', icon: Route },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/configuracoes', label: 'Configurações', icon: Settings }
]

const MOBILE_ITEMS = NAV_ITEMS.filter((item) => item.to !== '/configuracoes')

function Sidebar() {
  const { settings, toggleTheme } = useSettings()
  const isDark = settings.theme === 'dark'

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-brand-navy px-3 py-5 lg:flex">
      <div className="px-3">
        <Logo variant="light" showSlogan />
      </div>

      <nav className="mt-8 flex-1 space-y-1" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={19}
                    className={isActive ? 'text-brand-green' : 'text-slate-400 group-hover:text-slate-200'}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-green" />}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="space-y-3 border-t border-white/10 px-3 pt-4">
        <button
          type="button"
          onClick={() => toggleTheme().catch(() => {})}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          {isDark ? <Sun size={19} /> : <Moon size={19} />}
          {isDark ? 'Tema claro' : 'Tema escuro'}
        </button>
        <p className="px-3 text-[11px] text-slate-500">DINAMICO v{APP_VERSION}</p>
      </div>
    </aside>
  )
}

function MobileHeader() {
  const { settings, toggleTheme } = useSettings()
  const isDark = settings.theme === 'dark'
  const location = useLocation()
  const settingsActive = location.pathname === '/configuracoes'

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur lg:hidden">
      <div className="flex h-16 items-center justify-between gap-3 px-4">
        <NavLink to="/" aria-label="Ir para o início">
          <Logo />
        </NavLink>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleTheme().catch(() => {})}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-soft transition hover:bg-surface-muted hover:text-ink"
            aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <NavLink
            to="/configuracoes"
            aria-label="Configurações"
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
              settingsActive
                ? 'bg-brand-green/10 text-emerald-600 dark:text-brand-green'
                : 'text-ink-soft hover:bg-surface-muted hover:text-ink'
            }`}
          >
            <Settings size={20} />
          </NavLink>
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      aria-label="Navegação inferior"
    >
      <div className="grid grid-cols-5">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-colors ${
                  isActive
                    ? 'text-emerald-600 dark:text-brand-green'
                    : 'text-ink-soft hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-9 items-center justify-center rounded-lg transition ${
                      isActive ? 'bg-brand-green/10' : ''
                    }`}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

export default function AppLayout() {
  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-xl focus:bg-brand-navy focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Pular para o conteúdo
      </a>

      <Sidebar />
      <MobileHeader />

      <main id="conteudo" className="pb-24 lg:pb-10 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
