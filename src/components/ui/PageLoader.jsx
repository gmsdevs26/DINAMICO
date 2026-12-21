import { LoaderCircle } from 'lucide-react'

export default function PageLoader({ label = 'Carregando dados...' }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-ink-soft">
      <LoaderCircle size={30} className="animate-spin text-brand-green" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}
