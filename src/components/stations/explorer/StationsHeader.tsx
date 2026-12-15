// En-tête de la page Réseau : nom de la page, ce qu'on y trouve et trois
// chiffres qui changent (stations, villes, ouvertes maintenant).
// Volontairement sans recherche : la seule barre de recherche est celle de
// l'annuaire, juste en dessous.
import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'
import type { Station } from '@/types'
import { uniqueCities } from './utils'

function Stat({
  value,
  label,
  isLoading,
  tone = 'default',
}: {
  value: number
  label: string
  isLoading: boolean
  tone?: 'default' | 'open'
}) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="flex items-baseline gap-2">
        {isLoading ? (
          <Skeleton className="h-7 w-8" aria-hidden="true" />
        ) : (
          <span
            className={
              tone === 'open'
                ? 'flex items-baseline gap-1.5 text-2xl font-extrabold tabular-nums'
                : 'text-2xl font-extrabold tabular-nums'
            }
          >
            {tone === 'open' && (
              <span aria-hidden="true" className="mb-1 size-2 rounded-sm bg-green-600" />
            )}
            {value}
          </span>
        )}
        <span className="text-muted-foreground text-sm font-medium">{label}</span>
      </dd>
    </div>
  )
}

export function StationsHeader({
  stations,
  isLoading,
}: {
  stations: Station[] | undefined
  isLoading: boolean
}) {
  const { t } = useTranslation()
  const list = stations ?? []

  return (
    <header className="border-border bg-muted/50 border-b">
      <div className="mx-auto max-w-[1600px] px-4 pt-10 pb-7 sm:px-6 lg:px-8 lg:pt-12 lg:pb-9">
        <h1 className="max-w-3xl text-3xl leading-[1.08] font-extrabold tracking-tight sm:text-4xl lg:text-[2.75rem]">
          {t('stations.pageTitle')}
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl text-sm sm:text-base">
          {t('stations.pageSubtitle')}
        </p>

        <dl className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-4">
          <Stat value={list.length} label={t('stations.statStationsLabel')} isLoading={isLoading} />
          <Stat
            value={uniqueCities(list).length}
            label={t('stations.statCitiesLabel')}
            isLoading={isLoading}
          />
          <Stat
            value={list.filter((station) => station.openNow).length}
            label={t('stations.statOpenLabel')}
            isLoading={isLoading}
            tone="open"
          />
        </dl>
      </div>
    </header>
  )
}
