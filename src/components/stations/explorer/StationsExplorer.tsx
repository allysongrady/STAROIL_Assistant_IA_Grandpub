// Annuaire des stations : recherche + ville + « ouvertes maintenant » + tri,
// puis liste (moyen principal) et carte synchronisée (repère géographique).
// Desktop : deux colonnes, carte collante. Mobile : un seul mode à la fois
// (Liste / Carte) et fiche en feuille basse.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { useMediaQuery } from '@/hooks'
import { cn } from '@/lib/utils'
import type { Station } from '@/types'
import { FiltersBar } from './FiltersBar'
import { ResultsSummary } from './ResultsSummary'
import { StationDetail } from './StationDetail'
import { StationDetailSheet } from './StationDetailSheet'
import { StationList } from './StationList'
import { StationMapPanel } from './StationMapPanel'
import { StationViewToggle } from './StationViewToggle'
import { useStationsFilters, type StationSort } from './useStationsFilters'
import {
  earliestOpening,
  haversineKm,
  matchesQuery,
  slugify,
  type ExplorerLocation,
} from './utils'

export function StationsExplorer({
  stations,
  isLoading,
  isError,
  onRetry,
  mapAriaLabel,
  syncUrl = false,
  favorites,
  onToggleFavorite,
  initialLocation = null,
}: {
  stations: Station[] | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  mapAriaLabel: string
  syncUrl?: boolean
  favorites?: Set<string>
  onToggleFavorite?: (id: string) => void
  initialLocation?: ExplorerLocation | null
}) {
  const { t } = useTranslation()
  const isDesktop = useMediaQuery('(min-width: 64rem)')
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [location, setLocation] = useState<ExplorerLocation | null>(initialLocation)
  const [locating, setLocating] = useState(false)
  const [geoNote, setGeoNote] = useState<string | null>(null)

  const {
    city,
    setCity,
    cities,
    openOnly,
    setOpenOnly,
    openCount,
    sort,
    setSort,
    view,
    setView,
    total,
    filtered,
    sorted,
    resetFilters,
    hasActiveFilters,
  } = useStationsFilters({ stations, syncUrl, location, query, onQueryChange: setQuery })

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [fitSignal, setFitSignal] = useState(0)
  const itemRefs = useRef(new Map<string, HTMLElement>())

  const slugParam = searchParams.get('station')

  // Lien profond ?station=slug : sélection dès que les données arrivent.
  useEffect(() => {
    if (slugParam === null || stations === undefined) return
    const match = stations.find((station) => slugify(station.name) === slugParam)
    if (match) setSelectedId((current) => current ?? match.id)
  }, [slugParam, stations])

  // Sélection courante répercutée dans l'URL (slug stable, partageable).
  useEffect(() => {
    if (!syncUrl) return
    const selected = (stations ?? []).find((station) => station.id === selectedId)
    const params = new URLSearchParams(searchParams.toString())
    if (selected) params.set('station', slugify(selected.name))
    else params.delete('station')
    if (params.toString() !== searchParams.toString()) {
      setSearchParams(params, { replace: true })
    }
  }, [syncUrl, selectedId, stations, searchParams, setSearchParams])

  // Recadrage de la carte à chaque changement de résultat.
  const filteredKey = useMemo(() => filtered.map((station) => station.id).join(','), [filtered])
  useEffect(() => {
    if (stations === undefined || stations.length === 0) return
    setFitSignal((signal) => signal + 1)
  }, [filteredKey, stations])

  const requestLocation = (onLocated?: () => void) => {
    if (!('geolocation' in navigator)) {
      setGeoNote(t('stations.geoUnavailableHint'))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        setGeoNote(null)
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude })
        onLocated?.()
      },
      (error) => {
        setLocating(false)
        setGeoNote(
          error.code === error.PERMISSION_DENIED
            ? t('stations.geoDeniedHint')
            : t('stations.geoUnavailableHint'),
        )
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  }

  // Le tri « distance » n'a de sens qu'avec une position : on la demande
  // d'abord, puis on applique le tri une fois la position obtenue.
  const handleSortChange = (next: StationSort) => {
    if (next === 'distance' && location === null) {
      requestLocation(() => setSort('distance'))
      return
    }
    setSort(next)
  }

  const handleLocate = () => {
    if (location !== null) {
      setSort('distance')
      return
    }
    requestLocation(() => setSort('distance'))
  }

  const distanceTo = (station: Station): number | null =>
    location === null
      ? null
      : Math.round(haversineKm(location.lat, location.lng, station.lat, station.lng) * 10) / 10

  const detailStation = (stations ?? []).find((station) => station.id === detailId) ?? null
  const selectedStation = (stations ?? []).find((station) => station.id === selectedId) ?? null
  const mapCurrent = selectedStation ?? sorted[0]?.station ?? null

  // Prochaine ouverture quand la liste est vide mais que des stations fermées
  // correspondent : évite un cul-de-sac « aucun résultat ».
  const nextOpening = useMemo(() => {
    if (filtered.length > 0) return null
    const closed = (stations ?? []).filter(
      (station) =>
        !station.openNow &&
        (city === '' || station.city === city) &&
        matchesQuery(station, query),
    )
    return closed.length > 0 ? earliestOpening(closed) : null
  }, [filtered.length, stations, city, query])

  const selectStation = (id: string | null) => {
    setSelectedId(id)
    if (id === null || view === 'map') return
    requestAnimationFrame(() => {
      itemRefs.current.get(id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  }

  const openDetail = (id: string) => {
    setSelectedId(id)
    setDetailId(id)
  }

  const itemRef = (id: string) => (element: HTMLLIElement | null) => {
    if (element) itemRefs.current.set(id, element)
    else itemRefs.current.delete(id)
  }

  // En erreur, la carte n'a rien à montrer : la liste (message + relance) reste
  // visible quel que soit le mode choisi.
  const listHiddenOnMobile = !isError && view === 'map'
  const mapHiddenOnMobile = view === 'list'

  return (
    <div>
      <FiltersBar
        query={query}
        onQueryChange={setQuery}
        city={city}
        onCityChange={setCity}
        cities={cities}
        openOnly={openOnly}
        onOpenOnlyChange={setOpenOnly}
        openCount={openCount}
        sort={sort}
        onSortChange={handleSortChange}
        locate={location !== null}
        onLocate={handleLocate}
        locating={locating}
        geoNote={geoNote}
        hasActiveFilters={hasActiveFilters}
        onReset={resetFilters}
      />

      <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:hidden">
          <ResultsSummary shown={filtered.length} total={total} open={openCount} />
          <StationViewToggle view={view} onViewChange={setView} />
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div className={cn('min-w-0', listHiddenOnMobile && 'hidden lg:block')}>
            <div className="mb-3 hidden lg:block">
              <ResultsSummary shown={filtered.length} total={total} open={openCount} />
            </div>

            <div className={cn(detailStation !== null && 'lg:hidden')}>
              <StationList
                items={sorted}
                isLoading={isLoading}
                isError={isError}
                onRetry={onRetry}
                emptyTitle={t('stations.emptyTitle')}
                emptyHint={t('stations.emptyHint')}
                nextOpening={nextOpening}
                onResetFilters={resetFilters}
                selectedId={selectedId}
                highlightedId={highlightedId}
                favorites={favorites}
                onToggleFavorite={onToggleFavorite}
                onHover={setHighlightedId}
                onOpenDetail={openDetail}
                itemRef={itemRef}
              />
            </div>

            {detailStation !== null && (
              <div className="hidden lg:block">
                <StationDetail
                  station={detailStation}
                  distance={distanceTo(detailStation)}
                  onBack={() => setDetailId(null)}
                />
              </div>
            )}
          </div>

          {!isError && (
            <div
              className={cn(
                'mt-4 min-w-0 lg:mt-0 lg:sticky lg:top-[9.5rem]',
                mapHiddenOnMobile && 'hidden lg:block',
              )}
            >
              <StationMapPanel
                className="lg:h-[calc(100dvh-11rem)]"
                stations={filtered}
                selectedId={selectedId}
                onSelect={selectStation}
                ariaLabel={mapAriaLabel}
                isLoading={isLoading}
                fitSignal={fitSignal}
                highlightedId={highlightedId}
                current={mapCurrent}
                currentDistance={mapCurrent ? distanceTo(mapCurrent) : null}
                onOpenDetail={openDetail}
              />
            </div>
          )}
        </div>
      </div>

      <StationDetailSheet
        station={detailStation}
        distance={detailStation ? distanceTo(detailStation) : null}
        open={!isDesktop && detailStation !== null}
        onClose={() => setDetailId(null)}
      />
    </div>
  )
}
