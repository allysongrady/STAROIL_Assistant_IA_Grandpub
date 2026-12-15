// Résultats de l'annuaire : une seule surface bordée, lignes séparées par un
// filet. États chargement / erreur / vide traités explicitement.
import { useTranslation } from 'react-i18next'
import { RotateCcw } from 'lucide-react'
import { EmptyState } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StationCard } from './StationCard'
import type { FilteredStation } from './useStationsFilters'

export function StationList({
  items,
  isLoading,
  isError,
  onRetry,
  emptyTitle,
  emptyHint,
  nextOpening,
  onResetFilters,
  selectedId,
  highlightedId,
  favorites,
  onToggleFavorite,
  onHover,
  onOpenDetail,
  itemRef,
}: {
  items: FilteredStation[]
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  emptyTitle: string
  emptyHint: string
  /** Heure de la prochaine ouverture quand toutes les stations sont fermées. */
  nextOpening: string | null
  onResetFilters: () => void
  highlightedId: string | null
  selectedId: string | null
  favorites?: Set<string>
  onToggleFavorite?: (id: string) => void
  onHover: (id: string | null) => void
  onOpenDetail: (id: string) => void
  itemRef: (id: string) => (element: HTMLLIElement | null) => void
}) {
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label={t('common.loading')}
        className="border-border bg-card overflow-hidden rounded-2xl border"
      >
        <div className="divide-border divide-y">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2.5 px-5 py-5" aria-hidden="true">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3.5 w-64" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          ))}
        </div>
        <span className="sr-only">{t('common.loading')}</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="border-border bg-card rounded-2xl border px-5 py-8" role="alert">
        <p className="font-bold">{t('stations.loadErrorTitle')}</p>
        <p className="text-muted-foreground mt-1 text-sm">{t('common.loadError')}</p>
        <Button
          type="button"
          variant="outline"
          className="mt-4 h-11 rounded-[5px] px-5 font-semibold"
          onClick={onRetry}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {t('stations.retry')}
        </Button>
      </div>
    )
  }

  if (items.length === 0) {
    const description =
      nextOpening === null
        ? emptyHint
        : `${emptyHint} ${t('stations.nextOpening', { time: nextOpening })}`

    return (
      <div className="border-border bg-card rounded-2xl border">
        <EmptyState
          title={emptyTitle}
          description={description}
          action={
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-[5px] px-5 font-semibold"
              onClick={onResetFilters}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {t('stations.resetFilters')}
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-sm">
      <ul className="divide-border divide-y">
        {items.map(({ station, distance }) => (
          <StationCard
            key={station.id}
            station={station}
            distance={distance}
            selected={selectedId === station.id}
            highlighted={highlightedId === station.id}
            favorite={favorites?.has(station.id) ?? false}
            onToggleFavorite={onToggleFavorite}
            onHover={onHover}
            onOpenDetail={onOpenDetail}
            itemRef={itemRef(station.id)}
          />
        ))}
      </ul>
    </div>
  )
}
