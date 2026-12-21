import { forwardRef } from 'react'

export const Input = forwardRef(function Input(
  { className = '', invalid = false, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={`input-base ${invalid ? 'input-error' : ''} ${className}`}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
})

export const Select = forwardRef(function Select(
  { className = '', invalid = false, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      className={`input-base appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10 ${invalid ? 'input-error' : ''} ${className}`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235C6678' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")"
      }}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  )
})

export const Textarea = forwardRef(function Textarea(
  { className = '', invalid = false, rows = 3, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`input-base resize-y ${invalid ? 'input-error' : ''} ${className}`}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
})
