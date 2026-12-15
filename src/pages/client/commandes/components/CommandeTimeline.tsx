import { useTranslation } from 'react-i18next'
import { CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/utils'
import { COMMANDE_STATUT_LABEL_KEYS } from '../constants'
import type { CommandeHistoriqueEntry } from '../types'

interface CommandeTimelineProps {
  entries: CommandeHistoriqueEntry[]
  className?: string
}

function sortByDate(entries: CommandeHistoriqueEntry[]): CommandeHistoriqueEntry[] {
  return [...entries].sort((a, b) => {
    const aTime = new Date(a.date).getTime()
    const bTime = new Date(b.date).getTime()
    return (Number.isNaN(aTime) ? Infinity : aTime) - (Number.isNaN(bTime) ? Infinity : bTime)
  })
}

export function CommandeTimeline({ entries, className }: CommandeTimelineProps) {
  const { t } = useTranslation()

  if (entries.length === 0) {
    return <p className="text-muted-foreground text-sm">{t('commandesClient.timeline.empty')}</p>
  }

  const ordered = sortByDate(entries)

  return (
    <ol className={cn('space-y-0', className)}>
      {ordered.map((entry, index) => {
        const isLast = index === ordered.length - 1
        const statutLabel = entry.statut_display ||
          (entry.statut && COMMANDE_STATUT_LABEL_KEYS[entry.statut]
            ? t(COMMANDE_STATUT_LABEL_KEYS[entry.statut])
            : '')
        const label = entry.action_display || statutLabel

        return (
          <li key={entry.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <CheckCircle2
                aria-hidden="true"
                className={cn('size-5 shrink-0', isLast ? 'text-primary' : 'text-muted-foreground')}
              />
              {!isLast ? <span aria-hidden="true" className="bg-border w-px flex-1" /> : null}
            </div>
            <div className={cn('min-w-0', isLast ? 'pb-0' : 'pb-5')}>
              {label ? <p className="text-sm font-medium">{label}</p> : null}
              {entry.date ? (
                <p className="text-muted-foreground text-xs">{formatDateTime(entry.date)}</p>
              ) : null}
              {entry.utilisateur ? (
                <p className="text-muted-foreground text-xs">
                  {t('commandesClient.timeline.by', { name: entry.utilisateur })}
                </p>
              ) : null}
              {entry.commentaire ? (
                <p className="text-muted-foreground mt-1 text-sm">{entry.commentaire}</p>
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
