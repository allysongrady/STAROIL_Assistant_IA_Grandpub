// Creative, human-friendly 3D Mapbox block for the Landing Page.
// - Centered layout (mx-auto, max-w-7xl) without lateral block
// - Custom station markers with "Fuel" icon and click bounce/pulse animation
// - Enriched Mapbox 3D options: 3D extruded buildings (fill-extrusion) + 3D terrain elevation
// - Interactive Popups for rich station discovery (status, code, phone, GPS directions)
// - 4 Switchable Basemap Layers: 3D Immeubles, Plan Rues, Satellite, Nuit & Dark
// - Strictly NO rounded-full classes: modern squircle geometry throughout.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Map, {
  Layer,
  Marker,
  Popup,
  Source,
  type MapRef,
} from 'react-map-gl/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'
import {
  Building2,
  Compass,
  ExternalLink,
  Fuel,
  LocateFixed,
  Map as MapIcon,
  Minus,
  Moon,
  Navigation,
  Phone,
  Plus,
  RotateCcw,
  Satellite,
  Search,
  X,
  Zap,
} from 'lucide-react'
import { MAPBOX_TOKEN } from '@/config'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Station } from '@/types'

export interface StationsMapBlockProps {
  stations: Station[]
  totalCount: number
  selectedId?: string
  onSelect: (id: string) => void
  mapAriaLabel: string
  detailsHref: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

/** 4 Basemap Layers with 3D buildings and elevation options */
export const MAP_LAYERS = [
  {
    id: '3d',
    label: '3D Immeubles',
    style: 'mapbox://styles/mapbox/streets-v12',
    icon: Building2,
    pitch: 58,
    bearing: 25,
    enable3D: true,
    description: 'Bâtiments 3D & Relief',
  },
  {
    id: 'streets',
    label: 'Plan Rues',
    style: 'mapbox://styles/mapbox/streets-v12',
    icon: MapIcon,
    pitch: 0,
    bearing: 0,
    enable3D: false,
    description: 'Cartographie détaillée 2D',
  },
  {
    id: 'satellite',
    label: 'Satellite',
    style: 'mapbox://styles/mapbox/satellite-streets-v12',
    icon: Satellite,
    pitch: 45,
    bearing: 15,
    enable3D: false,
    description: 'Imagerie satellite HD',
  },
  {
    id: 'dark',
    label: 'Nuit & Dark',
    style: 'mapbox://styles/mapbox/dark-v11',
    icon: Moon,
    pitch: 55,
    bearing: 20,
    enable3D: true,
    description: 'Ambiance nocturne STAR OIL',
  },
] as const

type LayerMode = (typeof MAP_LAYERS)[number]['id']

function StationPin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"
        fill="currentColor"
        stroke="#fff"
        strokeWidth={1.4}
      />
      <g transform="translate(7 4) scale(0.42)">
        <path
          d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"
          fill="#fff"
        />
      </g>
    </svg>
  )
}

// Default coordinates centered on Bujumbura network core
const DEFAULT_CENTER = { lng: 29.3644, lat: -3.3822 }
const DEFAULT_ZOOM = 13

export function StationsMapBlock({
  stations,
  totalCount,
  selectedId,
  onSelect,
  mapAriaLabel,
  detailsHref,
  isLoading,
  isError,
  onRetry,
}: StationsMapBlockProps) {
  const { t } = useTranslation()
  const mapRef = useRef<MapRef | null>(null)
  const [currentLayerId, setCurrentLayerId] = useState<LayerMode>('3d')
  const [enable3DBuildings, setEnable3DBuildings] = useState(true)
  const [popupStation, setPopupStation] = useState<Station | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [bearing, setBearing] = useState(25)

  const currentLayer = useMemo(
    () => MAP_LAYERS.find((l) => l.id === currentLayerId) ?? MAP_LAYERS[0],
    [currentLayerId],
  )

  // Keep popup synced if selectedId changes from outside
  useEffect(() => {
    if (selectedId) {
      const match = stations.find((s) => s.id === selectedId)
      if (match) setPopupStation(match)
    }
  }, [selectedId, stations])

  // Click on a Fuel marker with camera swoop animation into 3D view
  const handleMarkerClick = useCallback(
    (station: Station) => {
      onSelect(station.id)
      setPopupStation(station)

      const map = mapRef.current
      if (map) {
        // High pitch and zoom reveal 3D extruded buildings around the station
        map.easeTo({
          center: [station.lng, station.lat],
          zoom: 16.5,
          pitch: currentLayer.enable3D ? 58 : 35,
          bearing: currentLayer.enable3D ? 28 : 0,
          duration: 1000,
          offset: [0, 60], // offsets slightly downward so popup fits nicely in view
        })
      }
    },
    [onSelect, currentLayer],
  )

  // Switch Layer with smooth camera adaptation
  const handleSwitchLayer = useCallback(
    (layerId: LayerMode) => {
      setCurrentLayerId(layerId)
      const target = MAP_LAYERS.find((l) => l.id === layerId)
      if (!target || !mapRef.current) return

      mapRef.current.easeTo({
        pitch: target.pitch,
        bearing: target.bearing,
        duration: 700,
      })
      setBearing(target.bearing)
    },
    [],
  )

  // Recenter map on all network stations
  const handleRecenter = useCallback(() => {
    const map = mapRef.current
    if (!map || stations.length === 0) return

    setPopupStation(null)
    onSelect('')

    if (stations.length === 1) {
      map.easeTo({
        center: [stations[0].lng, stations[0].lat],
        zoom: DEFAULT_ZOOM,
        pitch: currentLayer.pitch,
        bearing: currentLayer.bearing,
        duration: 800,
      })
      return
    }

    let minLng = Infinity
    let maxLng = -Infinity
    let minLat = Infinity
    let maxLat = -Infinity

    for (const s of stations) {
      if (s.lng < minLng) minLng = s.lng
      if (s.lng > maxLng) maxLng = s.lng
      if (s.lat < minLat) minLat = s.lat
      if (s.lat > maxLat) maxLat = s.lat
    }

    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      {
        padding: { top: 90, bottom: 90, left: 60, right: 60 },
        pitch: currentLayer.pitch,
        bearing: currentLayer.bearing,
        duration: 900,
      },
    )
  }, [stations, onSelect, currentLayer])

  // Reset North & Tilt
  const handleResetNorth = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    map.easeTo({ bearing: 0, pitch: 0, duration: 500 })
    setBearing(0)
  }, [])

  // Geolocation
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation || !mapRef.current) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.easeTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 15,
          pitch: 50,
          duration: 900,
        })
      },
      () => {
        // Fallback silently to default center if permission denied
        mapRef.current?.easeTo({
          center: [DEFAULT_CENTER.lng, DEFAULT_CENTER.lat],
          zoom: 14,
          duration: 800,
        })
      },
      { timeout: 8000 },
    )
  }, [])

  // Filtered station list for search dropdown
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return stations
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.city ?? '').toLowerCase().includes(q) ||
        (s.code ?? '').toLowerCase().includes(q) ||
        (s.address ?? '').toLowerCase().includes(q),
    )
  }, [stations, searchQuery])

  return (
    <div className="relative mx-auto w-full max-w-7xl overflow-hidden rounded-2xl border border-border/70 bg-muted/60 shadow-[0_24px_60px_rgba(91,26,146,0.06)]">
      {/* 1. Barre d'état & d'interaction supérieure flottante (Human-Friendly) */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6">
        {/* Badge réseau temps réel (angles squircle rounded-xl, PAS de rounded-full) */}
        <div className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-xl border border-border/70 bg-background/95 px-3.5 py-2 shadow-lg backdrop-blur-md">
          <span className="relative flex size-2.5 shrink-0">
            {!isError && <span className="absolute inline-flex h-full w-full animate-ping rounded-sm bg-emerald-400 opacity-75" />}
            <span className={cn('relative inline-flex size-2.5 rounded-sm', isError ? 'bg-destructive' : 'bg-emerald-500')} />
          </span>
          <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-foreground">
            <span className="truncate">Réseau STAR OIL en direct</span>
            <span className="shrink-0 text-muted-foreground font-normal">
              • {isLoading ? 'Chargement…' : `${totalCount} station${totalCount > 1 ? 's' : ''}`}
            </span>
            {isError ? <Button type="button" size="sm" variant="outline" onClick={onRetry}>Réessayer</Button> : null}
          </div>
        </div>

        {/* Boutons d'outils supérieurs : Recherche rapide & bascule 3D Bâtiments */}
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Bouton bascule 3D Bâtiments */}
          <button
            type="button"
            onClick={() => {
              setEnable3DBuildings((v) => !v)
              if (!enable3DBuildings && mapRef.current) {
                mapRef.current.easeTo({ pitch: 58, bearing: 25, duration: 600 })
              }
            }}
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold shadow-md backdrop-blur-md transition-all',
              enable3DBuildings
                ? 'border-brand bg-brand text-brand-foreground shadow-brand/20'
                : 'border-border/80 bg-background/95 text-foreground hover:border-brand/60',
            )}
            title="Activer/Désactiver l'extrusion 3D des immeubles"
          >
            <Building2 className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">3D Immeubles</span>
            <span
              className={cn(
                'size-2 rounded-sm',
                enable3DBuildings ? 'bg-white' : 'bg-muted-foreground',
              )}
            />
          </button>

          {/* Recherche rapide avec menu déroulant */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsSearchOpen((o) => !o)}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold shadow-md backdrop-blur-md transition-all',
                isSearchOpen
                  ? 'border-brand bg-brand text-brand-foreground'
                  : 'border-border/80 bg-background/95 text-foreground hover:border-brand',
              )}
              aria-expanded={isSearchOpen}
              aria-label="Rechercher une station"
            >
              <Search className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Trouver une station</span>
            </button>

            {/* Fenêtre déroulante de recherche */}
            {isSearchOpen && (
              <div className="absolute right-0 top-12 z-40 w-[min(18rem,calc(100vw-3rem))] sm:w-80 rounded-2xl border border-border/80 bg-background/98 p-3 shadow-2xl backdrop-blur-lg">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <input
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Nom, ville, code station..."
                    className="h-9 w-full rounded-xl border border-border bg-background pr-8 pl-9 text-xs outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 flex size-5 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>

                <div className="mt-2.5 max-h-56 overflow-y-auto space-y-1">
                  {searchResults.map((station) => (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => {
                        handleMarkerClick(station)
                        setIsSearchOpen(false)
                        setSearchQuery('')
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg p-2 text-left text-xs transition-colors',
                        station.id === selectedId
                          ? 'bg-brand/10 text-brand font-bold'
                          : 'hover:bg-muted/70 text-foreground',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{station.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {station.city} {station.code ? `• ${station.code}` : ''}
                        </p>
                      </div>
                      <Fuel className="size-4 shrink-0 text-brand" />
                    </button>
                  ))}
                  {searchResults.length === 0 && (
                    <p className="p-3 text-center text-xs text-muted-foreground">
                      Aucune station correspondante.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Carte Mapbox 3D plein cadre */}
      <div className="relative scroll-scale-map bg-muted/60">
        <Map
          ref={mapRef}
          mapboxAccessToken={MAPBOX_TOKEN}
          initialViewState={{
            longitude: DEFAULT_CENTER.lng,
            latitude: DEFAULT_CENTER.lat,
            zoom: DEFAULT_ZOOM,
            pitch: currentLayer.pitch,
            bearing: currentLayer.bearing,
          }}
          mapStyle={currentLayer.style}
          terrain={
            currentLayer.enable3D
              ? { source: 'mapbox-dem', exaggeration: 1.25 }
              : undefined
          }
          maxPitch={80}
          minZoom={4}
          maxZoom={20}
          cooperativeGestures
          dragRotate
          onClick={() => {
            // Background click deselects
            setPopupStation(null)
            onSelect('')
          }}
          aria-label={mapAriaLabel}
          style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
        >
          {/* Source DEM pour le relief 3D du terrain */}
          {currentLayer.enable3D && (
            <Source
              id="mapbox-dem"
              type="raster-dem"
              tiles={[
                `https://api.mapbox.com/v4/mapbox.mapbox-terrain-dem-v1/{z}/{x}/{y}.pngraw?access_token=${MAPBOX_TOKEN}`,
              ]}
              tileSize={512}
              maxzoom={14}
            />
          )}

          {/* Couche d'extrusion 3D des immeubles Mapbox (fill-extrusion) */}
          {enable3DBuildings && (currentLayer.id === '3d' || currentLayer.id === 'dark') && (
            <Layer
              id="3d-buildings"
              source="composite"
              source-layer="building"
              filter={['==', 'extrude', 'true']}
              type="fill-extrusion"
              minzoom={13}
              paint={{
                'fill-extrusion-color':
                  currentLayer.id === 'dark' ? '#2b233a' : '#ddd5eb',
                'fill-extrusion-height': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  13,
                  0,
                  14.5,
                  ['get', 'height'],
                ],
                'fill-extrusion-base': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  13,
                  0,
                  14.5,
                  ['get', 'min_height'],
                ],
                'fill-extrusion-opacity': 0.85,
              }}
            />
          )}

          {/* Marqueurs identiques à ceux de la page Stations */}
          {stations.map((station, index) => {
            const isSelected = station.id === (popupStation?.id ?? selectedId)

            return (
              <Marker
                key={station.id}
                longitude={station.lng}
                latitude={station.lat}
                pitchAlignment="viewport"
                rotationAlignment="viewport"
                onClick={(e) => {
                  e.originalEvent.stopPropagation()
                  handleMarkerClick(station)
                }}
              >
                <button
                  type="button"
                  aria-label={`${station.name} — ${station.openNow ? t('stations.open') : t('stations.closed')}`}
                  aria-current={isSelected ? 'true' : undefined}
                  style={{ animationDelay: `${Math.min(index, 15) * 50}ms` }}
                  className={cn(
                    'marker-drop relative block transition-transform hover:scale-110',
                    station.openNow ? 'text-brand' : 'text-muted-foreground',
                    isSelected && 'z-30 scale-125 drop-shadow-xl',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                  )}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="marker-pulse absolute -inset-1 rounded-full border-2 border-brand"
                    />
                  )}
                  <span
                    key={isSelected ? 'selected' : 'idle'}
                    className={cn('block', isSelected && 'marker-bounce')}
                  >
                    <StationPin className="size-11 drop-shadow-md" />
                  </span>
                  <span className="sr-only">{station.name}</span>
                </button>
              </Marker>
            )
          })}

          {/* 3. Pop-up d'identification riche et human-friendly au clic sur un marqueur */}
          {popupStation && (
            <Popup
              longitude={popupStation.lng}
              latitude={popupStation.lat}
              anchor="bottom"
              offset={[0, -42]}
              closeButton={false}
              closeOnClick={false}
              onClose={() => {
                setPopupStation(null)
                onSelect('')
              }}
              maxWidth="330px"
              className="custom-station-popup [&_.mapboxgl-popup-content]:rounded-2xl [&_.mapboxgl-popup-content]:border [&_.mapboxgl-popup-content]:border-border/80 [&_.mapboxgl-popup-content]:bg-background/98 [&_.mapboxgl-popup-content]:p-0 [&_.mapboxgl-popup-content]:shadow-2xl [&_.mapboxgl-popup-content]:backdrop-blur-lg [&_.mapboxgl-popup-tip]:border-t-background"
            >
              <div className="w-[300px] sm:w-[320px] overflow-hidden p-4">
                {/* En-tête du popup : icône Fuel + nom station + fermeture */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-sm">
                      <Fuel className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-extrabold text-foreground">
                        {popupStation.name}
                      </h4>
                      <p className="truncate text-xs text-muted-foreground">
                        {popupStation.city} • {popupStation.address}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPopupStation(null)
                      onSelect('')
                    }}
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Fermer le popup"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Badges d'état de la station */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold',
                      popupStation.openNow
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <span className="size-1.5 rounded-sm bg-current" />
                    {popupStation.openNow ? 'Ouverte actuellement' : 'Fermée'}
                  </span>

                  {popupStation.degradedMode && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 font-bold text-amber-700 dark:text-amber-400">
                      <Zap className="size-3" aria-hidden="true" />
                      Mode résilient actif
                    </span>
                  )}

                  {popupStation.code && (
                    <span className="rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                      {popupStation.code}
                    </span>
                  )}
                </div>

                {/* Horaires et téléphone */}
                <div className="mt-2.5 space-y-1 rounded-xl bg-muted/40 p-2.5 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Horaires :</span>
                    <span className="font-semibold text-foreground">
                      {popupStation.hours || '24h/24 & 7j/7'}
                    </span>
                  </div>
                  {popupStation.phone && (
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Contact :</span>
                      <a
                        href={`tel:${popupStation.phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                      >
                        <Phone className="size-3" aria-hidden="true" />
                        <span>{popupStation.phone}</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Boutons d'action : Navigation & Appel */}
                <div className="mt-3.5 flex items-center gap-2">
                  <Button
                    asChild
                    className="h-9 flex-1 rounded-xl bg-brand text-xs font-bold text-brand-foreground shadow-sm hover:bg-brand/90 transition-all"
                  >
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${popupStation.lat},${popupStation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation className="mr-1.5 size-3.5" aria-hidden="true" />
                      Itinéraire GPS
                    </a>
                  </Button>

                  {popupStation.phone && (
                    <Button
                      asChild
                      variant="outline"
                      className="h-9 rounded-xl border-border px-3 text-xs font-semibold hover:border-brand"
                    >
                      <a href={`tel:${popupStation.phone}`} title="Appeler la station">
                        <Phone className="size-3.5 text-brand" aria-hidden="true" />
                      </a>
                    </Button>
                  )}

                  <Button
                    asChild
                    variant="ghost"
                    className="h-9 rounded-xl px-2.5 text-xs hover:bg-muted"
                  >
                    <a
                      href={detailsHref}
                      title="Voir la fiche détaillée"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </div>
            </Popup>
          )}
        </Map>

        {/* 4. Dock inférieur gauche : Les différents LAYERS (Fonds de carte) */}
        <div className="pointer-events-none absolute bottom-4 left-3 z-20 max-w-[calc(100%-5rem)] sm:left-4">
          <div className="pointer-events-auto flex flex-col gap-1.5">
            {/* Bouton dépliant des layers */}
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-border/80 bg-background/95 p-1 shadow-xl backdrop-blur-md">
              {MAP_LAYERS.map((layer) => {
                const Icon = layer.icon
                const isActive = layer.id === currentLayerId

                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => handleSwitchLayer(layer.id)}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all',
                      isActive
                        ? 'bg-brand text-brand-foreground shadow-sm'
                        : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                    )}
                    title={layer.description}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">{layer.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* 5. Pile de contrôles de zoom & navigation (en bas à droite) */}
        <div className="pointer-events-none absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2">
          {/* Recentrage & Boussole */}
          <div className="pointer-events-auto flex flex-col gap-1 rounded-xl border border-border/80 bg-background/95 p-1 shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={handleLocateMe}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Me localiser"
              aria-label="Me localiser"
            >
              <LocateFixed className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRecenter}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Recentrer sur le réseau"
              aria-label="Recentrer sur le réseau"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </button>
            {bearing !== 0 && (
              <button
                type="button"
                onClick={handleResetNorth}
                className="flex size-8 items-center justify-center rounded-lg text-brand transition-colors hover:bg-muted"
                title="Rétablir le Nord"
                aria-label="Rétablir le Nord"
              >
                <Compass className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Pile Zoom In / Zoom Out */}
          <div className="pointer-events-auto flex flex-col gap-1 rounded-xl border border-border/80 bg-background/95 p-1 shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Zoom avant"
              aria-label="Zoom avant"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Zoom arrière"
              aria-label="Zoom arrière"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
