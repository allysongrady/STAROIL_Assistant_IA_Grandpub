// Shared mapping helpers for payment methods and entity statuses.
import type { LucideIcon } from 'lucide-react'
import {
  Banknote,
  CreditCard,
  QrCode,
  Smartphone,
  Waves,
} from 'lucide-react'
import type { PaymentMethod } from '@/types'

export const SUPPORT_ICONS: Record<PaymentMethod, LucideIcon> = {
  carte: CreditCard,
  ticket: QrCode,
  wave: Waves,
  'orange-money': Smartphone,
  especes: Banknote,
}

export const SUPPORT_LABEL_KEYS: Record<PaymentMethod, string> = {
  carte: 'payment.carte',
  ticket: 'payment.ticket',
  wave: 'payment.wave',
  'orange-money': 'payment.orangeMoney',
  especes: 'payment.especes',
}

// ID-based helpers for the shared schema (`type_support_id`, `statut_transaction_id`).
export const SUPPORT_ID_ICONS: Record<number, LucideIcon> = {
  1: CreditCard,
  2: QrCode,
  3: Waves,
  4: Smartphone,
  5: Banknote,
}

export const SUPPORT_ID_LABEL_KEYS: Record<number, string> = {
  1: 'payment.carte',
  2: 'payment.ticket',
  3: 'payment.wave',
  4: 'payment.orangeMoney',
  5: 'payment.especes',
}

export const TRANSACTION_STATUS_IDS: Record<number, string> = {
  1: 'success',
  2: 'pending',
  3: 'failed',
}

export const TRANSACTION_STATUS_VARIANTS: Record<
  string,
  { variant: 'default' | 'secondary' | 'destructive'; labelKey: string }
> = {
  success: { variant: 'default', labelKey: 'status.success' },
  pending: { variant: 'secondary', labelKey: 'status.pending' },
  failed: { variant: 'destructive', labelKey: 'status.failed' },
  active: { variant: 'default', labelKey: 'status.active' },
  blocked: { variant: 'destructive', labelKey: 'status.blocked' },
  valid: { variant: 'default', labelKey: 'status.valid' },
  used: { variant: 'secondary', labelKey: 'status.used' },
  expired: { variant: 'secondary', labelKey: 'status.expired' },
  cancelled: { variant: 'destructive', labelKey: 'status.cancelled' },
  ouverte: { variant: 'secondary', labelKey: 'status.ouverte' },
  en_cours: { variant: 'default', labelKey: 'status.enCours' },
  resolue: { variant: 'default', labelKey: 'status.resolue' },
  rejetee: { variant: 'destructive', labelKey: 'status.rejetee' },
}
