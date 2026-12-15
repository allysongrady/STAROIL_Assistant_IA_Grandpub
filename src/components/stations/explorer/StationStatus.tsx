// Pastille de statut d'une station : toujours icône + texte + heure, jamais la
// couleur seule (lisibilité daltoniens, contraste AA sur les deux thèmes).
import { useTranslation } from 'react-i18next'
import { CheckCircle2, XCircle } from 'lucide-react'
import type { Station } from '@/types'
import { splitHours } from './utils'

export function StationStatus({
  station,
  className = '',
}: {
  station: Station
  className?: string
}) {
  const { t } = useTranslation()
  const hours = splitHours(station.hours)

  if (station.openNow) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md bg-green-600/10 px-2.5 py-1 text-xs font-bold text-green-800 dark:bg-green-400/15 dark:text-green-300 ${className}`}
      >
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
        {hours ? t('stations.openUntil', { time: hours.close }) : t('stations.open')}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-bold text-foreground/70 ${className}`}
    >
      <XCircle className="size-3.5 shrink-0" aria-hidden="true" />
      {hours ? t('stations.closedOpensAt', { time: hours.open }) : t('stations.closed')}
    </span>
  )
}
