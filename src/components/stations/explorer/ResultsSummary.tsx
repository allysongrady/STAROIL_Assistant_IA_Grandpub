// Résumé des résultats : « 8 stations affichées · 6 ouvertes ». Compteurs en
// gras, séparateur graphique plutôt qu'un point typographique.
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export function ResultsSummary({
  shown,
  total,
  open,
  className,
}: {
  shown: number
  total: number
  open: number
  className?: string
}) {
  const { t } = useTranslation()

  return (
    <p aria-live="polite" className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm', className)}>
      <span className="font-bold tabular-nums">
        {t('stations.stationsShown', { count: shown })}
      </span>
      {shown !== total && (
        <span className="text-muted-foreground tabular-nums">
          {t('stations.resultsTotal', { count: total })}
        </span>
      )}
      <span aria-hidden="true" className="bg-border size-1 rounded-full" />
      <span className="text-muted-foreground inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2 rounded-full bg-green-600" />
        <span className="tabular-nums">{t('stations.resultsOpen', { count: open })}</span>
      </span>
    </p>
  )
}
