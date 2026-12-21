import { APP_NAME } from '../constants/app'

export function LogoMark({ className = 'h-10 w-10' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label={`Logotipo ${APP_NAME}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="48" height="48" rx="13" fill="#0B1220" />
      <rect width="48" height="48" rx="13" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" />
      <path
        d="M14 9.5h9c8.6 0 14.5 5.9 14.5 14.5S31.6 38.5 23 38.5h-9v-29Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="m22 17.5 6.5 6.5-6.5 6.5"
        fill="none"
        stroke="#00C896"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Logo({ variant = 'default', showSlogan = false, className = '' }) {
  const light = variant === 'light'

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <LogoMark className="h-10 w-10 shrink-0" />
      <div className="min-w-0">
        <p
          className={`text-[1.05rem] font-extrabold leading-none tracking-[0.16em] ${
            light ? 'text-white' : 'text-ink'
          }`}
        >
          DINAMICO<span className="text-brand-green">.</span>
        </p>
        {showSlogan && (
          <p
            className={`mt-1 text-[11px] leading-tight ${
              light ? 'text-slate-400' : 'text-ink-soft'
            }`}
          >
            Logística inteligente. Entregas eficientes.
          </p>
        )}
      </div>
    </div>
  )
}
