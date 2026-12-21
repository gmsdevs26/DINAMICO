export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className = ''
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 px-5 text-center ${
        compact ? 'py-8' : 'py-12'
      } ${className}`}
    >
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-ink-soft">
          <Icon size={26} aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-5 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  )
}
