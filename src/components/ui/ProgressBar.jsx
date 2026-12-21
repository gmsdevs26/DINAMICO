export default function ProgressBar({ value = 0, label, className = '' }) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0))

  return (
    <div className={className}>
      {label && (
        <div className="mb-2 flex items-center justify-between gap-3 text-xs font-medium text-ink-soft">
          <span>{label}</span>
          <span>{safeValue}%</span>
        </div>
      )}
      <div
        className="h-2.5 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
        aria-label={label ?? 'Progresso das entregas'}
      >
        <div
          className="h-full rounded-full bg-brand-green transition-[width] duration-500 ease-out"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  )
}
