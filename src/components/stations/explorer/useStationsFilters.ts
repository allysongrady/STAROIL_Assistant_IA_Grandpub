// État de l'annuaire : recherche libre, ville, « ouvertes maintenant », tri et
// mode d'affichage (liste / carte sur mobile). Synchronisé avec l'URL :
// ?ville= &ouvertes=1 &tri= (status|distance|name) &station= (slug).
// La recherche reste locale (aucune entrée d'historique à chaque frappe) et les
// écritures se font en `replace`.
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Station } from '@/types'
import { haversineKm, matchesQuery, uniqueCities, type ExplorerLocation } from './utils'

/** `status` = stations ouvertes d'abord (défaut sans position). */
export type StationSort = 'distance' | 'status' | 'name'
/** Présentation des résultats : liste (défaut) ou carte, sur petit écran. */
export type StationView = 'list' | 'map'

export interface FilteredStation {
  station: Station
  distance: number | null
}

const SORTS: StationSort[] = ['distance', 'status', 'name']

function readSort(value: string | null): StationSort {
  return (SORTS as string[]).includes(value ?? '') ? (value as StationSort) : 'status'
}

export function useStationsFilters(options: {
  stations: Station[] | undefined
  syncUrl: boolean
  location: ExplorerLocation | null
  query: string
  onQueryChange: (value: string) => void
}) {
  const { stations, syncUrl, location, query, onQueryChange: setQuery } = options
  const [searchParams, setSearchParams] = useSearchParams()

  const [city, setCity] = useState<string>(() => (syncUrl ? (searchParams.get('ville') ?? '') : ''))
  const [openOnly, setOpenOnly] = useState<boolean>(() =>
    syncUrl
      ? searchParams.get('ouvertes') === '1' || searchParams.get('categorie') === 'open'
      : false,
  )
  const [sort, setSort] = useState<StationSort>(() =>
    syncUrl ? readSort(searchParams.get('tri')) : 'status',
  )
  const [view, setView] = useState<StationView>('list')

  // Écriture URL quand les filtres changent (uniquement si différente).
  useEffect(() => {
    if (!syncUrl) return
    const params = new URLSearchParams()
    if (city) params.set('ville', city)
    if (openOnly) params.set('ouvertes', '1')
    if (sort !== 'status') params.set('tri', sort)
    const stationSlug = searchParams.get('station')
    if (stationSlug) params.set('station', stationSlug)
    if (params.toString() !== searchParams.toString()) {
      setSearchParams(params, { replace: true })
    }
  }, [syncUrl, city, openOnly, sort, searchParams, setSearchParams])

  const list = stations ?? []
  const cities = useMemo(() => uniqueCities(list), [list])
  const openCount = useMemo(() => list.filter((station) => station.openNow).length, [list])

  const filtered = useMemo(
    () =>
      list.filter((station) => {
        if (openOnly && !station.openNow) return false
        if (city !== '' && station.city !== city) return false
        return matchesQuery(station, query)
      }),
    [list, openOnly, city, query],
  )

  const withDistance = useMemo<FilteredStation[]>(
    () =>
      filtered.map((station) => ({
        station,
        distance:
          location === null
            ? null
            : haversineKm(location.lat, location.lng, station.lat, station.lng),
      })),
    [filtered, location],
  )

  // « Distance » sans position retombe sur « ouvertes d'abord » : le tri
  // affiché reste cohérent avec le tri réellement appliqué.
  const effectiveSort: StationSort =
    sort === 'distance' && location === null ? 'status' : sort

  const sorted = useMemo(() => {
    const items = [...withDistance]
    if (effectiveSort === 'distance') {
      items.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
    } else if (effectiveSort === 'status') {
      items.sort(
        (a, b) =>
          Number(b.station.openNow) - Number(a.station.openNow) ||
          a.station.name.localeCompare(b.station.name, 'fr'),
      )
    } else {
      items.sort((a, b) => a.station.name.localeCompare(b.station.name, 'fr'))
    }
    return items
  }, [withDistance, effectiveSort])

  const resetFilters = () => {
    setQuery('')
    setCity('')
    setOpenOnly(false)
    setSort(location === null ? 'status' : 'distance')
  }

  const hasActiveFilters =
    query.trim() !== '' || city !== '' || openOnly || sort !== 'status'

  return {
    query,
    setQuery,
    city,
    setCity,
    cities,
    openOnly,
    setOpenOnly,
    sort,
    setSort,
    effectiveSort,
    view,
    setView,
    openCount,
    total: list.length,
    filtered,
    sorted,
    resetFilters,
    hasActiveFilters,
  }
}
