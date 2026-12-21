import { LoaderCircle } from 'lucide-react'

const VARIANTS = {
  primary:
    'bg-brand-green text-brand-navy shadow-sm shadow-brand-green/25 hover:bg-emerald-400 active:bg-emerald-500',
  secondary:
    'bg-brand-navy text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-brand-navy dark:hover:bg-slate-100',
  outline:
    'border border-line bg-surface text-ink hover:border-ink-soft/30 hover:bg-surface-muted',
  ghost: 'text-ink-soft hover:bg-surface-muted hover:text-ink',
  danger: 'bg-brand-red text-white shadow-sm shadow-brand-red/20 hover:bg-red-600',
  soft: 'bg-brand-green/10 text-emerald-700 hover:bg-brand-green/15 dark:text-brand-green',
  warning: 'bg-brand-orange/10 text-amber-700 hover:bg-brand-orange/15 dark:text-brand-orange',
  dangerSoft: 'bg-brand-red/10 text-red-600 hover:bg-brand-red/15 dark:text-red-400'
}

const SIZES = {
  sm: 'min-h-12 px-3 text-xs',
  md: 'min-h-12 px-4 text-sm',
  lg: 'min-h-14 px-5 text-base',
  icon: 'h-12 w-12 p-0'
}

export default function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  icon: Icon,
  iconPosition = 'left',
  children,
  disabled = false,
  type = 'button',
  ...props
}) {
  const isNativeButton = Component === 'button'
  const iconElement = loading ? (
    <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
  ) : Icon ? (
    <Icon size={18} aria-hidden="true" />
  ) : null

  return (
    <Component
      className={`inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-green/30 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none dark:disabled:border-white/10 dark:disabled:bg-white/10 dark:disabled:text-slate-400 ${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${className}`}
      {...(isNativeButton ? { type, disabled: disabled || loading } : {})}
      aria-disabled={!isNativeButton && (disabled || loading) ? true : undefined}
      {...props}
    >
      {iconPosition === 'left' && iconElement}
      {children}
      {iconPosition === 'right' && iconElement}
    </Component>
  )
}
