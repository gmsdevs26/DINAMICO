import {
  CheckCircle2,
  RotateCcw,
  SkipForward,
  Store,
  XCircle
} from 'lucide-react'
import { DELIVERY_STATUS } from './deliveryStatus'

export const STATUS_LABELS = Object.freeze({
  [DELIVERY_STATUS.DELIVERED]: 'Feito',
  [DELIVERY_STATUS.CLOSED]: 'Cliente fechado',
  [DELIVERY_STATUS.SKIPPED]: 'Entrega pulada',
  [DELIVERY_STATUS.PARTIAL_RETURN]: 'Devolução parcial',
  [DELIVERY_STATUS.FULL_RETURN]: 'Devolução total'
})

export const STATUS_ACTIONS = Object.freeze([
  {
    status: DELIVERY_STATUS.DELIVERED,
    label: 'Feito',
    shortLabel: 'Concluir',
    icon: CheckCircle2,
    variant: 'soft'
  },
  {
    status: DELIVERY_STATUS.CLOSED,
    label: 'Cliente fechado',
    shortLabel: 'Cliente fechado',
    icon: Store,
    variant: 'warning'
  },
  {
    status: DELIVERY_STATUS.SKIPPED,
    label: 'Pular entrega',
    shortLabel: 'Pular',
    icon: SkipForward,
    variant: 'warning'
  },
  {
    status: DELIVERY_STATUS.PARTIAL_RETURN,
    label: 'Devolução parcial',
    shortLabel: 'Devol. parcial',
    icon: RotateCcw,
    variant: 'outline'
  },
  {
    status: DELIVERY_STATUS.FULL_RETURN,
    label: 'Devolução total',
    shortLabel: 'Devol. total',
    icon: XCircle,
    variant: 'dangerSoft'
  }
])

export const RETURN_STATUSES = Object.freeze([
  DELIVERY_STATUS.PARTIAL_RETURN,
  DELIVERY_STATUS.FULL_RETURN
])
