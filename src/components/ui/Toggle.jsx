import { useId } from 'react'

export default function Toggle({ checked, onChange, label, description, disabled = false }) {
  const id = useId()
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      aria-describedby={description ? descriptionId : undefined}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-4 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-green/30 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="min-w-0 flex-1">
        <span id={labelId} className="block text-sm font-semibold text-ink">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="mt-1 block text-xs leading-relaxed text-ink-soft">
            {description}
          </span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-center gap-1.5">
        <span
          aria-hidden="true"
          className={`flex h-8 w-14 items-center rounded-full border-2 p-1 transition-colors duration-200 ${
            checked
              ? 'border-brand-green bg-brand-green'
              : 'border-ink-soft/50 bg-surface-muted'
          }`}
        >
          <span
            className={`block h-5 w-5 rounded-full shadow-sm transition-transform duration-200 ${
              checked ? 'translate-x-6 bg-white' : 'translate-x-0 bg-ink-soft'
            }`}
          />
        </span>
        <span
          aria-hidden="true"
          className={`text-[10px] font-bold uppercase tracking-wide ${
            checked ? 'text-ink' : 'text-ink-soft'
          }`}
        >
          {checked ? 'Ativado' : 'Desativado'}
        </span>
      </span>
    </button>
  )
}
