import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import ScrollToTop from './components/ScrollToTop'
import PageLoader from './components/ui/PageLoader'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const NewLoadPage = lazy(() => import('./pages/NewLoadPage'))
const ClientsPage = lazy(() => import('./pages/ClientsPage'))
const RoutePage = lazy(() => import('./pages/RoutePage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const LoadsPage = lazy(() => import('./pages/LoadsPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader label="Carregando..." />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="cargas" element={<LoadsPage />} />
            <Route path="cargas/nova" element={<NewLoadPage />} />
            <Route path="clientes" element={<ClientsPage />} />
            <Route path="rota" element={<RoutePage />} />
            <Route path="historico" element={<HistoryPage />} />
            <Route path="historico/:loadId" element={<RoutePage />} />
            <Route path="perfil" element={<ProfilePage />} />
            <Route path="configuracoes" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
