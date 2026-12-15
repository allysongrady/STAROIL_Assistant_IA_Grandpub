// Panneau carte de l'organigramme des stations : la carte reste le repère
// géographique, la liste reste le moyen principal de choisir une station.
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { StationMap } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Station } from '@/types'
import { StationStatus } from './StationStatus'
import { formatDecimal, shortName } from './utils'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

export function StationMapPanel({
  stations,
  selectedId,
  onSelect,
  ariaLabel,
  isLoading,
  fitSignal,
  highlightedId,
  current,
  currentDistance,
  onOpenDetail,
  className,
}: {
  stations: Station[]
  selectedId: string | null
  onSelect: (id: string) => void
  ariaLabel: string
  isLoading: boolean
  fitSignal: number
  highlightedId: string | null
  /** Station mise en avant : la sélection, sinon le premier résultat. */
  current: Station | null
  currentDistance: number | null
  onOpenDetail: (id: string) => void
  className?: string
}) {
  const { t, i18n } = useTranslation()
  const distanceValue =
    currentDistance === null
      ? null
      : t('stations.distanceKm', {
          distance: formatDecimal(currentDistance, i18n.language),
        })

  return (
    <div
      className={cn(
        'border-border bg-card relative overflow-hidden rounded-2xl border shadow-sm',
        className,
      )}
    >
      <div className="relative h-[62vh] min-h-[320px] w-full lg:h-full lg:min-h-[480px]">
        {isLoading ? (
          <Skeleton className="h-full w-full rounded-none" />
        ) : (
          <StationMap
            stations={stations}
            selectedId={selectedId ?? undefined}
            onSelect={onSelect}
            ariaLabel={ariaLabel}
            showControls
            showSelectedBlock={false}
            framed={false}
            defaultStyle="3d"
            highlightedId={highlightedId}
            fitSignal={fitSignal}
            className="h-full w-full"
          />
        )}

        {!isLoading && stations.length === 0 && (
          <div className="bg-background/85 pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6 backdrop-blur-sm">
            <p className="text-muted-foreground max-w-xs text-center text-sm">
              {t('stations.mapNoResults')}
            </p>
          </div>
        )}
      </div>

      {current && !isLoading && (
        <div className="border-border bg-background/95 border-t p-3 lg:absolute lg:top-3 lg:right-3 lg:w-[19rem] lg:rounded-xl lg:border lg:shadow-lg lg:backdrop-blur">
          <p className="truncate text-sm font-bold">{shortName(current.name)}</p>
          {(current.address || current.city) && (
            <p className="text-muted-foreground mt-0.5 truncate text-xs">
              {current.address}
              {current.address && current.city ? ', ' : ''}
              {current.city}
            </p>
          )}
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="flex flex-wrap items-center gap-1.5">
              <StationStatus station={current} />
              {distanceValue !== null && (
                <span className="text-muted-foreground text-xs font-semibold tabular-nums">
                  {distanceValue}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => onOpenDetail(current.id)}
              aria-label={`${t('stations.cardDetails')} — ${shortName(current.name)}`}
              className={cn(
                'bg-secondary text-secondary-foreground hover:bg-brand hover:text-brand-foreground flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors',
                FOCUS_RING,
              )}
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
