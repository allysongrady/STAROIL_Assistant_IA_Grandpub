// Barre d'outils collante de l'annuaire : une seule recherche, un filtre ville,
// une bascule « ouvertes maintenant », un tri et le bouton de géolocalisation.
// Aucun filtre sans données : tout ce qui est affiché produit un résultat.
import { useTranslation } from 'react-i18next'
import { LoaderCircle, LocateFixed, RotateCcw, Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { StationSort } from './useStationsFilters'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

const CONTROL_HEIGHT = 'h-11'

export function FiltersBar({
  query,
  onQueryChange,
  city,
  onCityChange,
  cities,
  openOnly,
  onOpenOnlyChange,
  openCount,
  sort,
  onSortChange,
  locate,
  onLocate,
  locating,
  geoNote,
  hasActiveFilters,
  onReset,
}: {
  query: string
  onQueryChange: (value: string) => void
  city: string
  onCityChange: (value: string) => void
  cities: string[]
  openOnly: boolean
  onOpenOnlyChange: (value: boolean) => void
  openCount: number
  sort: StationSort
  onSortChange: (value: StationSort) => void
  /** Une position est déjà connue : le tri par distance est disponible. */
  locate: boolean
  onLocate: () => void
  locating: boolean
  geoNote: string | null
  hasActiveFilters: boolean
  onReset: () => void
}) {
  const { t } = useTranslation()

  return (
    <div className="sticky top-[76px] z-30 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
      <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-3">
          {/* Recherche libre : nom, ville, adresse ou code station. */}
          <div className="relative min-w-0 lg:w-[21rem] lg:shrink-0">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={t('stations.searchPlaceholder')}
              aria-label={t('stations.searchPlaceholder')}
              className={cn(
                CONTROL_HEIGHT,
                'border-border bg-background pr-10 pl-10 shadow-none focus-visible:ring-2 focus-visible:ring-brand/30',
              )}
            />
            {query !== '' && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label={t('stations.clearSearch')}
                className={cn(
                  'text-muted-foreground hover:text-foreground absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md transition-colors',
                  FOCUS_RING,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <Select
              value={city}
              onChange={(event) => onCityChange(event.target.value)}
              aria-label={t('stations.filterCity')}
              className={cn(CONTROL_HEIGHT, 'w-full min-w-[9.5rem] sm:w-auto')}
              selectClassName={CONTROL_HEIGHT}
            >
              <option value="">{t('stations.allCities')}</option>
              {cities.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => onOpenOnlyChange(!openOnly)}
              aria-pressed={openOnly}
              className={cn(
                CONTROL_HEIGHT,
                'inline-flex items-center gap-2 rounded-[5px] border px-3.5 text-sm font-semibold transition-colors',
                FOCUS_RING,
                openOnly
                  ? 'border-brand bg-brand text-brand-foreground'
                  : 'border-border bg-background hover:border-brand hover:text-brand',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full',
                  openOnly ? 'bg-brand-foreground' : 'bg-green-600',
                )}
              />
              {t('stations.openNowFilter')}
              <span
                className={cn(
                  'text-xs font-bold tabular-nums',
                  openOnly ? 'text-brand-foreground/80' : 'text-muted-foreground',
                )}
              >
                {openCount}
              </span>
            </button>

            <Select
              value={sort}
              onChange={(event) => onSortChange(event.target.value as StationSort)}
              aria-label={t('stations.sortLabel')}
              className={cn(CONTROL_HEIGHT, 'w-full min-w-[10rem] sm:w-auto')}
              selectClassName={CONTROL_HEIGHT}
            >
              <option value="status">{t('stations.sortStatus')}</option>
              <option value="distance">{t('stations.sortDistance')}</option>
              <option value="name">{t('stations.sortName')}</option>
            </Select>

            <button
              type="button"
              onClick={onLocate}
              aria-pressed={locate}
              className={cn(
                CONTROL_HEIGHT,
                'inline-flex items-center gap-2 rounded-[5px] border px-3.5 text-sm font-semibold transition-colors',
                FOCUS_RING,
                locate
                  ? 'border-brand/40 bg-accent text-brand'
                  : 'border-border bg-background text-foreground hover:border-brand hover:text-brand',
              )}
            >
              {locating ? (
                <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="size-4 shrink-0" aria-hidden="true" />
              )}
              {t('stations.locateAction')}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onReset}
                className={cn(
                  CONTROL_HEIGHT,
                  'text-brand inline-flex items-center gap-1.5 rounded-[5px] px-2 text-sm font-bold',
                  FOCUS_RING,
                )}
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                {t('stations.resetFilters')}
              </button>
            )}
          </div>
        </div>

        {geoNote !== null && (
          <p role="status" className="text-muted-foreground mt-2 text-xs">
            {geoNote}
          </p>
        )}
      </div>
    </div>
  )
}
