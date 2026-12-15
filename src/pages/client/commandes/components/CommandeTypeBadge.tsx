import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { COMMANDE_TYPE_ICONS, COMMANDE_TYPE_LABEL_KEYS } from '../constants'
import type { CommandeType } from '../types'

interface CommandeTypeBadgeProps {
  type: CommandeType
  /** Libellé brut renvoyé par le serveur, prioritaire s'il est fourni. */
  label?: string
}

export function CommandeTypeBadge({ type, label }: CommandeTypeBadgeProps) {
  const { t } = useTranslation()
  const Icon = COMMANDE_TYPE_ICONS[type]
  const labelKey = COMMANDE_TYPE_LABEL_KEYS[type]

  return (
    <Badge variant="secondary">
      {Icon ? <Icon aria-hidden="true" /> : null}
      {label || (labelKey ? t(labelKey) : type)}
    </Badge>
  )
}
