const TONES = {
  neutral: 'border-line bg-surface-muted text-ink-soft',
  success: 'border-brand-green/20 bg-brand-green/10 text-emerald-700 dark:text-brand-green',
  warning: 'border-brand-orange/25 bg-brand-orange/10 text-amber-700 dark:text-brand-orange',
  danger: 'border-brand-red/20 bg-brand-red/10 text-red-600 dark:text-red-400',
  info: 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  navy: 'border-brand-navy/10 bg-brand-navy text-white'
}

export default function Badge({ tone = 'neutral', icon: Icon, className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none ${TONES[tone] ?? TONES.neutral} ${className}`}
    >
      {Icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </span>
  )
}
