import { useState } from 'react'
import { useToast } from '../components/ui/ToastProvider'
import { RETURN_STATUSES, STATUS_LABELS } from '../constants/deliveryActions'
import { isRetryableStatus } from '../constants/deliveryStatus'
import { applyStatusAction, registerOccurrence } from '../repositories/deliveriesRepository'

function retryableDeliveries(deliveries) {
  const open = deliveries.filter((delivery) => isRetryableStatus(delivery.status))
  return open.length ? open : deliveries
}

export default function useDeliveryActions(loadId, { onStatusApplied } = {}) {
  const toast = useToast()
  const [occurrenceModal, setOccurrenceModal] = useState(null)
  const [occurrenceText, setOccurrenceText] = useState('')
  const [occurrenceReason, setOccurrenceReason] = useState('')
  const [occurrenceSaving, setOccurrenceSaving] = useState(false)

  function openOccurrence(targetDeliveries, { stop = null, status = null } = {}) {
    setOccurrenceModal({ deliveries: targetDeliveries, stop, status })
    setOccurrenceText('')
    setOccurrenceReason('')
  }

  function closeOccurrence() {
    if (!occurrenceSaving) setOccurrenceModal(null)
  }

  async function applyStatus(targetDeliveries, status, meta = {}) {
    if (RETURN_STATUSES.includes(status)) {
      openOccurrence(targetDeliveries, { ...meta, status })
      return null
    }

    const result = await applyStatusAction(
      loadId,
      targetDeliveries.map((delivery) => delivery.id),
      status,
      STATUS_LABELS[status]
    )

    onStatusApplied?.({ status, deliveries: targetDeliveries, result })
    toast.success(`${STATUS_LABELS[status]}: ${result.count} nota(s) atualizada(s).`)
    return result
  }

  async function handleDeliveryStatus(delivery, status) {
    return applyStatus([delivery], status)
  }

  async function handleStopStatus(stop, status) {
    return applyStatus(retryableDeliveries(stop.deliveries), status, { stop })
  }

  async function handleStatusSave() {
    if (!occurrenceModal) return

    const text = occurrenceText.trim()
    const reason = occurrenceReason.trim()

    if (!text) {
      toast.error('Descreva a ocorrência antes de salvar.')
      return
    }

    setOccurrenceSaving(true)

    try {
      const deliveryIds = occurrenceModal.deliveries.map((delivery) => delivery.id)

      if (occurrenceModal.status) {
        const result = await applyStatusAction(
          loadId,
          deliveryIds,
          occurrenceModal.status,
          STATUS_LABELS[occurrenceModal.status],
          { occurrence: text, occurrenceReason: reason }
        )
        onStatusApplied?.({
          status: occurrenceModal.status,
          deliveries: occurrenceModal.deliveries,
          result
        })
        toast.success(
          `${STATUS_LABELS[occurrenceModal.status]} registrada: ${result.count} nota(s) atualizada(s).`
        )
      } else {
        await registerOccurrence(loadId, deliveryIds, text, reason)
        toast.success('Ocorrência registrada na carga.')
      }

      setOccurrenceModal(null)
      setOccurrenceText('')
      setOccurrenceReason('')
    } catch (error) {
      toast.error(error?.message ?? 'Não foi possível registrar a ocorrência.')
    } finally {
      setOccurrenceSaving(false)
    }
  }

  function handleDeliveryOccurrence(delivery) {
    openOccurrence([delivery])
  }

  function handleStopOccurrence(stop) {
    openOccurrence(stop.deliveries, { stop })
  }

  return {
    occurrenceModal,
    occurrenceText,
    occurrenceReason,
    occurrenceSaving,
    setOccurrenceText,
    setOccurrenceReason,
    closeOccurrence,
    handleStatusSave,
    handleDeliveryStatus,
    handleStopStatus,
    handleDeliveryOccurrence,
    handleStopOccurrence
  }
}
