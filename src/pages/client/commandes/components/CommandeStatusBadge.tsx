import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { COMMANDE_STATUT_CLASSES, COMMANDE_STATUT_LABEL_KEYS } from '../constants'
import type { CommandeStatut } from '../types'

interface CommandeStatusBadgeProps {
  statut: CommandeStatut
  /** Libellé brut renvoyé par le serveur, prioritaire s'il est fourni. */
  label?: string
  className?: string
}

export function CommandeStatusBadge({ statut, label, className }: CommandeStatusBadgeProps) {
  const { t } = useTranslation()
  const labelKey = COMMANDE_STATUT_LABEL_KEYS[statut]
  const classes = COMMANDE_STATUT_CLASSES[statut]

  return (
    <Badge variant="outline" className={cn(classes, className)}>
      {label || (labelKey ? t(labelKey) : statut)}
    </Badge>
  )
}
