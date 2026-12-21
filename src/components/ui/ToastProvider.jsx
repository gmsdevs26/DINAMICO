import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { createId } from '../../utils/id'

export const ToastContext = createContext(null)

const TOAST_META = {
  success: {
    icon: CheckCircle2,
    className: 'border-brand-green/30 bg-surface text-ink',
    iconClass: 'text-emerald-600 dark:text-brand-green'
  },
  error: {
    icon: AlertCircle,
    className: 'border-brand-red/30 bg-surface text-ink',
    iconClass: 'text-brand-red'
  },
  info: {
    icon: Info,
    className: 'border-line bg-surface text-ink',
    iconClass: 'text-sky-600 dark:text-sky-400'
  }
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const clear = useCallback(() => setToasts([]), [])

  const push = useCallback(
    (message, options = {}) => {
      const id = createId('toast')
      const type = options.type ?? 'success'

      setToasts((current) => {
        const withoutDuplicate = current.filter(
          (toast) => toast.message !== message || toast.type !== type
        )

        return [...withoutDuplicate, { id, message, type }].slice(-2)
      })
      window.setTimeout(() => dismiss(id), options.duration ?? 4500)

      return id
    },
    [dismiss]
  )

  const value = useMemo(
    () => ({
      toast: push,
      success: (message, options) => push(message, { ...options, type: 'success' }),
      error: (message, options) => push(message, { ...options, type: 'error' }),
      info: (message, options) => push(message, { ...options, type: 'info' }),
      dismiss,
      clear
    }),
    [push, dismiss, clear]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[70] flex flex-col gap-2 sm:left-auto sm:right-6 sm:bottom-6 sm:w-96"
      >
        {toasts.map((toast) => {
          const meta = TOAST_META[toast.type] ?? TOAST_META.info
          const Icon = meta.icon

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg shadow-black/5 animate-slide-up ${meta.className}`}
            >
              <Icon size={19} className={`mt-0.5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
              <p className="flex-1 text-sm leading-relaxed">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-ink-soft transition hover:bg-surface-muted hover:text-ink"
                aria-label="Fechar aviso"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast deve ser usado dentro de ToastProvider.')
  }

  return context
}
