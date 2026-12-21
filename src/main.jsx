import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import './styles/index.css'
import App from './App'
import { ToastProvider } from './components/ui/ToastProvider'
import { SettingsProvider } from './hooks/useSettings'
import { STORAGE_KEYS } from './constants/app'

try {
  const storedTheme = localStorage.getItem(STORAGE_KEYS.theme)
  if (storedTheme === 'dark') {
    document.documentElement.classList.add('dark')
    document.documentElement.style.colorScheme = 'dark'
  }
} catch {
  // O tema será aplicado pelas configurações quando o banco carregar.
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <SettingsProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <App />
        </BrowserRouter>
      </SettingsProvider>
    </ToastProvider>
  </StrictMode>
)
