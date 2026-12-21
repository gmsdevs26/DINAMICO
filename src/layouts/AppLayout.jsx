import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  History,
  House,
  Moon,
  Package,
  PackagePlus,
  Route,
  Settings,
  Sun,
  UserRound,
  Users
} from 'lucide-react'
import Logo from '../components/Logo'
import { APP_VERSION } from '../constants/app'
import { useSettings } from '../hooks/useSettings'

const NAV_ITEMS = [
  { to: '/', label: 'Início', icon: House, end: true },
  { to: '/rota', label: 'Minha rota', icon: Route },
  { to: '/cargas', label: 'Cargas', icon: Package },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/perfil', label: 'Perfil', icon: UserRound },
  { to: '/cargas/nova', label: 'Nova carga', icon: PackagePlus },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/configuracoes', label: 'Configurações', icon: Settings }
]

const MOBILE_ITEMS = [
  { to: '/', label: 'Início', icon: House, end: true },
  { to: '/rota', label: 'Minha rota', icon: Route },
  { to: '/cargas', label: 'Cargas', icon: Package },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/perfil', label: 'Perfil', icon: UserRound }
]

function Sidebar() {
  const { settings, toggleTheme } = useSettings()
  const isDark = settings.theme === 'dark'

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-brand-navy px-3 py-5 lg:flex">
      <div className="px-3">
        <Logo variant="light" showSlogan />
      </div>

      <nav className="mt-8 flex-1 space-y-1" aria-label="Navegação principal">
        {NAV_ITEMS.map((item, index) => {
          const Icon = item.icon
          const separated = index === 5

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  separated ? 'mt-3 border-t border-white/10 pt-4' : ''
                } ${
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
          className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          {isDark ? 'Tema claro' : 'Tema escuro'}
        </button>
        <p className="px-3 text-xs text-slate-500">DINAMICO v{APP_VERSION}</p>
      </div>
    </aside>
  )
}

function MobileHeader() {
  const { settings, toggleTheme } = useSettings()
  const isDark = settings.theme === 'dark'
  const location = useLocation()
  const profileActive = location.pathname === '/perfil'

  return (
    <header className="safe-top sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-xl lg:hidden">
      <div className="flex h-14 items-center justify-between gap-3 px-4">
        <NavLink to="/" aria-label="Ir para o início" className="flex min-h-12 items-center">
          <Logo />
        </NavLink>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleTheme().catch(() => {})}
            className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-soft transition hover:bg-surface-muted hover:text-ink"
            aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {isDark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
          </button>
          <NavLink
            to="/perfil"
            aria-label="Abrir perfil"
            className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${
              profileActive
                ? 'bg-brand-green/10 text-emerald-700 dark:text-brand-green'
                : 'text-ink-soft hover:bg-surface-muted hover:text-ink'
            }`}
          >
            <UserRound size={20} aria-hidden="true" />
          </NavLink>
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 shadow-[0_-8px_30px_-18px_rgba(11,18,32,0.35)] backdrop-blur-xl lg:hidden"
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
                `relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'text-emerald-700 dark:text-brand-green'
                    : 'text-ink-soft hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-12 items-center justify-center rounded-xl transition ${
                      isActive ? 'bg-brand-green/10' : ''
                    }`}
                  >
                    <Icon size={22} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-green"
                    />
                  )}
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

      <main id="conteudo" className="pb-mobile-nav lg:pb-10 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
