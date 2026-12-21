import { AlertTriangle, Info } from 'lucide-react'
import Button from '../ui/Button'
import Field from '../ui/Field'
import { Textarea } from '../ui/FormControls'
import Modal from '../ui/Modal'
import { STATUS_LABELS } from '../../constants/deliveryActions'
import { OCCURRENCE_REASONS } from '../../constants/deliveryStatus'

export default function OccurrenceDialog({
  modal,
  text,
  reason,
  saving,
  onTextChange,
  onReasonChange,
  onClose,
  onSave
}) {
  if (!modal) return null

  const isReturn = Boolean(modal.status)
  const title = isReturn
    ? `Registrar ${STATUS_LABELS[modal.status].toLowerCase()}`
    : 'Registrar ocorrência'
  const description = modal.stop
    ? `Parada #${modal.stop.sequence} · ${modal.stop.clientName}`
    : modal.deliveries?.length === 1
      ? `${modal.deliveries[0].invoiceNumber ? `NF ${modal.deliveries[0].invoiceNumber} · ` : ''}${modal.deliveries[0].clientName}`
      : `${modal.deliveries.length} notas`

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={onSave}
            loading={saving}
            icon={AlertTriangle}
          >
            {isReturn ? 'Salvar devolução' : 'Salvar ocorrência'}
          </Button>
        </div>
      }
    >
      {isReturn && (
        <p className="mb-4 rounded-xl border border-brand-orange/25 bg-brand-orange/10 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-orange-200">
          A nota será marcada como {STATUS_LABELS[modal.status].toLowerCase()} e o motivo ficará
          registrado na carga.
        </p>
      )}

      <Field
        label="Motivo"
        hint="Escolha um motivo comum ou descreva no campo abaixo."
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Motivos comuns">
          {OCCURRENCE_REASONS.map((item) => {
            const selected = reason === item

            return (
              <button
                key={item}
                type="button"
                aria-pressed={selected}
                onClick={() => onReasonChange(selected ? '' : item)}
                className={`min-h-12 rounded-xl border px-3 text-xs font-semibold transition ${
                  selected
                    ? 'border-brand-green bg-brand-green/15 text-ink'
                    : 'border-line bg-surface text-ink-soft hover:border-ink-soft/30 hover:text-ink'
                }`}
              >
                {item}
              </button>
            )
          })}
        </div>
      </Field>

      <Field
        label="Descrição"
        htmlFor="occurrence-description"
        required
        hint="Ex.: caixa amassada, item faltando, pedido trocado pelo vendedor."
        className="mt-4"
      >
        <Textarea
          id="occurrence-description"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          rows={4}
          maxLength={1000}
          placeholder="Descreva o que aconteceu na entrega"
          autoFocus
        />
      </Field>
      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        A ocorrência fica vinculada à carga e pode ser desfeita pela última alteração.
      </p>
    </Modal>
  )
}
