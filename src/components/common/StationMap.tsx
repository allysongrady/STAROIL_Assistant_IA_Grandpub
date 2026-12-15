// Interactive Mapbox map of the STAR OIL network with grid-based clustering.
//
// - View modes: 3D (default, tilted terrain), Plan (streets) and Satellite.
//   The user's choice persists in localStorage; automatic fallback to Plan
//   on reduced-motion, data-saver, missing WebGL or low fps (with a toast).
// - Fond de carte simple `streets-v12` (sombre `dark-v11` en dark mode).
//   Les pays des stations en base sont délimités par leurs vraies frontières
//   Mapbox (couche admin-0, ISO détectés dynamiquement), contour brand.
// - No Mapbox popup: selection syncs with the list (marker enlarges,
//   map eases to the station).
// - Overlays en deux piles anti-collision (gauche : bloc station + Calques +
//   Légende ; droite : contrôles + échelle + attribution), pointer-events none
//   sauf enfants interactifs, mobiles <640px sans superposition.
// - Itinéraire in-app : géolocalisation au clic, un seul appel Directions API
//   (driving), tracé violet sous les marqueurs, résumé + Ouvrir dans Maps +
//   Annuler, replis (adresse Mapbox, retry) et aria-live.
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import Map, {
  Layer,
  Marker,
  Popup,
  Source,
  type MapRef,
} from 'react-map-gl/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'
import {
  Check,
  Compass,
  Fuel,
  Layers,
  LoaderCircle,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minus,
  Mountain,
  Navigation,
  RotateCcw,
  Satellite,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { MAPBOX_TOKEN } from '@/config'
import { countryColor, getStationCountry, type StationCountry } from '@/services/geo'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { useThemeStore } from '@/store'
import type { Station } from '@/types'
import { cn } from '@/lib/utils'

const BOUNDS = { minLng: 28.9, maxLng: 31.0, minLat: -4.6, maxLat: -2.3 }

/** Styles Mapbox partagés par le landing et la page Stations. */
export const STATION_MAP_STREETS_STYLE = 'mapbox://styles/mapbox/streets-v12'
export const STATION_MAP_DARK_STYLE = 'mapbox://styles/mapbox/dark-v11'
export const STATION_MAP_SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12'
export const STATION_MAP_RELIEF_STYLE = 'mapbox://styles/mapbox/outdoors-v12'

const STYLE_STORAGE_KEY = 'star-oil.map-style'
const PITCH_3D = 50
const EASE_MS = 500

const STYLE_MODES = [
  { id: '3d', icon: Mountain, nameKey: 'stations.layer3D', descKey: 'stations.layer3DDesc' },
  { id: 'plan', icon: MapIcon, nameKey: 'stations.layerPlan', descKey: 'stations.layerPlanDesc' },
  { id: 'satellite', icon: Satellite, nameKey: 'stations.layerSatellite', descKey: 'stations.layerSatelliteDesc' },
] as const

export type StyleMode = (typeof STYLE_MODES)[number]['id']

// Stations closer than this (in degrees) are grouped at overview zoom levels.
const CLUSTER_DEG = 0.02
const CLUSTER_ZOOM = 9

interface Cluster {
  id: string
  lat: number
  lng: number
  count: number
  stations: Station[]
}

function clusterStations(stations: Station[], zoom: number): Cluster[] {
  const clusters: Cluster[] = []
  const clusterDistance = CLUSTER_DEG / 2 ** Math.max(0, zoom - CLUSTER_ZOOM)
  for (const station of stations) {
    const existing = clusters.find(
      (c) =>
        Math.abs(c.lat - station.lat) < clusterDistance &&
        Math.abs(c.lng - station.lng) < clusterDistance,
    )
    if (existing) {
      const total = existing.count
      existing.lat = (existing.lat * total + station.lat) / (total + 1)
      existing.lng = (existing.lng * total + station.lng) / (total + 1)
      existing.count += 1
      existing.stations.push(station)
    } else {
      clusters.push({
        id: `c-${station.id}`,
        lat: station.lat,
        lng: station.lng,
        count: 1,
        stations: [station],
      })
    }
  }
  return clusters
}

/** Repère carte : bulbe coloré + flamme blanche à la place du cercle creux. */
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

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function saveDataEnabled(): boolean {
  return (
    (navigator as { connection?: { saveData?: boolean } }).connection?.saveData ?? false
  )
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function initialStyleMode(fallback: StyleMode = '3d'): StyleMode {
  try {
    const stored = window.localStorage.getItem(STYLE_STORAGE_KEY)
    if (stored === '3d' || stored === 'plan' || stored === 'satellite') return stored
  } catch {
    /* stockage indisponible */
  }
  if (prefersReducedMotion() || saveDataEnabled() || !webglAvailable()) return 'plan'
  return fallback
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

/** Échelle maison (aucun chevauchement possible avec les autres contrôles). */
function ScaleBar({ zoom, lat }: { zoom: number; lat: number }) {
  const metersPerPixel = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom
  const target = metersPerPixel * 64
  const pow = 10 ** Math.floor(Math.log10(Math.max(target, 1)))
  const value = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= target) ?? 10 * pow
  const width = Math.max(28, Math.round(value / metersPerPixel))
  const label = value >= 1000 ? `${value / 1000} km` : `${value} m`
  return (
    <div className="flex flex-col items-end gap-0.5 rounded bg-background/80 px-1.5 py-1 backdrop-blur" aria-hidden="true">
      <span className="text-[10px] font-semibold leading-none">{label}</span>
      <span
        className="block h-1 border-x-2 border-b-2 border-current"
        style={{ width }}
      />
    </div>
  )
}

type RouteStatus = 'idle' | 'locating' | 'address' | 'calculating' | 'ready' | 'error'

/** Bouton Calques + menu des fonds de carte (logique inchangée, positionnée par le parent). */
function LayersControl({
  menuRef,
  layersOpen,
  onToggle,
  styleMode,
  onChoose,
  menuPosition = 'above',
}: {
  menuRef: RefObject<HTMLDivElement | null>
  layersOpen: boolean
  onToggle: () => void
  styleMode: StyleMode
  onChoose: (mode: StyleMode) => void
  menuPosition?: 'above' | 'below'
}) {
  const { t } = useTranslation()
  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={layersOpen}
        aria-label={t('stations.layers')}
        onClick={onToggle}
        className={cn(
          'inline-flex min-h-11 h-11 min-w-11 items-center justify-center gap-2 rounded-md bg-background/90 px-3.5 text-sm font-semibold shadow backdrop-blur transition-colors hover:text-brand',
          FOCUS_RING,
          layersOpen && 'text-brand ring-2 ring-brand/40',
        )}
      >
        <Layers className="size-4" aria-hidden="true" />
        <span className="hidden text-sm font-semibold sm:inline">
          {t('stations.layers')}
        </span>
      </button>
      {layersOpen && (
        <ul
          role="menu"
          aria-label={t('stations.layers')}
          className={cn(
            'absolute left-0 z-20 w-64 overflow-hidden rounded-xl border bg-popover p-1.5 shadow-xl',
            menuPosition === 'above' ? 'bottom-full mb-2' : 'top-full mt-2',
          )}
        >
          {STYLE_MODES.map((mode) => {
            const Icon = mode.icon
            const active = styleMode === mode.id
            return (
              <li key={mode.id} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => onChoose(mode.id)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent',
                    FOCUS_RING,
                  )}
                >
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-full',
                      active ? 'bg-brand text-brand-foreground' : 'bg-accent text-brand',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('flex items-center gap-1.5 text-sm', active && 'font-bold')}>
                      {t(mode.nameKey)}
                      {active && <Check className="size-4 shrink-0" aria-hidden="true" />}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                      {t(mode.descKey)}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Bouton Légende + dialogue (logique inchangée, positionné par le parent). */
function LegendControl({
  menuRef,
  legendOpen,
  onToggle,
  variant,
  menuPosition = 'above',
  uniformMarkers = false,
  countryLegend = null,
}: {
  menuRef: RefObject<HTMLDivElement | null>
  legendOpen: boolean
  onToggle: () => void
  variant: 'default' | 'home'
  menuPosition?: 'above' | 'below'
  uniformMarkers?: boolean
  /** Lignes pays (couleur + nom) : remplace la légende par statut quand fournie. */
  countryLegend?: Array<{ code: string; name: string; color: string }> | null
}) {
  const { t } = useTranslation()
  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={legendOpen}
        aria-label={t('stations.legend')}
        onClick={onToggle}
        className={cn(
          'inline-flex min-h-11 h-11 min-w-11 items-center justify-center gap-2 rounded-md bg-background/90 px-3.5 text-sm font-semibold shadow backdrop-blur transition-colors hover:text-brand',
          FOCUS_RING,
          legendOpen && 'text-brand ring-2 ring-brand/40',
        )}
      >
        <MapPin className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t('stations.legend')}</span>
      </button>
      {legendOpen && (
        <div
          role="dialog"
          aria-label={t('stations.legend')}
          className={cn(
            'absolute left-0 z-20 w-56 rounded-xl border bg-popover p-3 shadow-xl',
            menuPosition === 'above' ? 'bottom-full mb-2' : 'top-full mt-2',
          )}
        >
          <ul className="space-y-2.5 text-xs">
            {variant === 'home' ? (
              countryLegend ? (
                <>
                  {countryLegend.map((entry) => (
                    <li key={entry.code} className="flex items-center gap-2">
                      <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-white shadow" style={{ backgroundColor: entry.color }}>
                        <Fuel className="size-3.5 text-white" />
                      </span>
                      {entry.name}
                    </li>
                  ))}
                </>
              ) : uniformMarkers ? (
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-white shadow" style={{ backgroundColor: 'var(--brand)' }}>
                    <Fuel className="size-3.5 text-white" />
                  </span>
                  {t('stations.legendStation')}
                </li>
              ) : (
                <>
                  <li className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-white shadow" style={{ backgroundColor: 'var(--brand)' }}>
                      <Fuel className="size-3.5 text-white" />
                    </span>
                    {t('stations.open')}
                  </li>
                  <li className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-white shadow" style={{ backgroundColor: 'var(--map-closed)' }}>
                      <Fuel className="size-3.5 text-white" />
                    </span>
                    {t('stations.closed')}
                  </li>
                </>
              )
            ) : (
              <>
                <li className="flex items-center gap-2">
                  <StationPin className="size-6 shrink-0 text-brand" />
                  {t('stations.legendStation')}
                </li>
                <li className="flex items-center gap-2">
                  <StationPin className="size-6 shrink-0 text-muted-foreground" />
                  {t('stations.closed')}
                </li>
              </>
            )}
            <li className="flex items-center gap-2">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                3
              </span>
              {t('stations.legendGroup')}
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}

interface RouteInfo {
  originLng: number
  originLat: number
  originLabel: string
  destLng: number
  destLat: number
  durationMin: number
  distanceKm: number
}

interface RouteGeometry {
  type: 'LineString'
  coordinates: number[][]
}

interface AddressSuggestion {
  id: string
  place_name: string
  center: [number, number]
}

interface StationMapProps {
  /** Liste dynamique (déjà filtrée) des stations à afficher. */
  stations: Station[]
  selectedId?: string
  onSelect?: (id: string) => void
  interactive?: boolean
  className?: string
  /** Affiche le compteur + bouton de recentrage (haut-gauche). */
  showControls?: boolean
  /** Affiche le bloc station sélectionnée (pile basse-gauche). */
  showSelectedBlock?: boolean
  /** Cible du lien « Voir les détails » quand la carte est basse. */
  detailsHref?: string
  /** Libellé d'accessibilité de la région carte. */
  ariaLabel?: string
  /**
   * Gestes coopératifs : Ctrl + molette pour zoomer, deux doigts sur tactile.
   * Évite de piéger le scroll de la page sous la carte.
   */
  cooperativeGestures?: boolean
  /** Cadre arrondi + bordure autour de la carte. Désactivé en plein-bleed. */
  framed?: boolean
  /**
   * Variante visuelle. `home` applique la direction desktop Google-Maps :
   * pastilles, tracé bleu, chips hauts, calques carrés, pas de compteur.
   * `default` conserve le rendu actuel (autres pages).
   */
  variant?: 'default' | 'home'
  /** Signal de démarrage d'itinéraire (bouton Aperçu du panneau). */
  routeRequest?: { stationId: string; nonce: number } | null
  /** Observateur d'état d'itinéraire (durée/distance pour la fiche). */
  onRouteStateChange?: (state: {
    status: RouteStatus
    stationId: string | null
    durationMin: number | null
    distanceKm: number | null
  }) => void
  /** Les marqueurs ne se montent qu'une fois armés (cascade d'entrée). */
  markersArmed?: boolean
  /** Cadre toutes les stations à l'activation (séquence d'intro). */
  playIntro?: boolean
  /**
   * Marqueurs uniformes (violet) sans distinction ouvert/fermé.
   * À utiliser quand la source ne fournit aucun statut d'ouverture.
   */
  uniformMarkers?: boolean
  /** Id du marqueur à mettre en avant (survol d'une carte de liste). */
  highlightedId?: string | null
  /** Incrémente pour recadrer sur les stations (fitBounds), ex. filtres. */
  fitSignal?: number
  /** Appelé quand l'utilisateur déplace la carte lui-même (geste natif). */
  onMapInteraction?: () => void
  /** Style initial quand aucun choix n'est stocké (défaut : 3d). */
  defaultStyle?: StyleMode
}

export function StationMap({
  stations,
  selectedId,
  onSelect,
  interactive = true,
  className,
  showControls = true,
  showSelectedBlock = false,
  detailsHref,
  ariaLabel,
  cooperativeGestures = false,
  framed = true,
  variant = 'default',
  routeRequest = null,
  onRouteStateChange,
  markersArmed = true,
  playIntro = false,
  uniformMarkers = false,
  highlightedId = null,
  fitSignal = 0,
  onMapInteraction,
  defaultStyle = '3d',
}: StationMapProps) {
  const { t, i18n } = useTranslation()
  const { info, error } = useToast()
  const theme = useThemeStore((s) => s.theme)
  const mapRef = useRef<MapRef>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const layersMenuRef = useRef<HTMLDivElement>(null)
  const legendRef = useRef<HTMLDivElement>(null)
  const fpsCheckedRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const lastOriginRef = useRef<{ lng: number; lat: number; label: string } | null>(null)
  const prevCameraRef = useRef<{ center: [number, number]; zoom: number; bearing: number; pitch: number } | null>(null)
  const [zoom, setZoom] = useState(CLUSTER_ZOOM)
  const [centerLat, setCenterLat] = useState(-3.4)
  const [bearing, setBearing] = useState(0)
  const [userDot, setUserDot] = useState<{ lng: number; lat: number } | null>(null)
  const [compact, setCompact] = useState(false)
  const [styleMode, setStyleMode] = useState<StyleMode>(() => initialStyleMode(defaultStyle))
  const [layersOpen, setLayersOpen] = useState(false)
  const [legendOpen, setLegendOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [routeStatus, setRouteStatus] = useState<RouteStatus>('idle')
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null)
  const [routeError, setRouteError] = useState<'geo' | 'empty' | 'api' | null>(null)
  const [routeGeo, setRouteGeo] = useState<RouteGeometry | null>(null)
  const [startPoint, setStartPoint] = useState<{ lng: number; lat: number } | null>(null)
  const [addrQuery, setAddrQuery] = useState('')
  const [addrResults, setAddrResults] = useState<AddressSuggestion[]>([])
  const [addrSearching, setAddrSearching] = useState(false)
  // Pays par station (variante home) : résolu une fois par point, cache local.
  const [countryById, setCountryById] = useState<Record<string, StationCountry>>({})
  // Station affichée dans le popup d'identification (variante home).
  const [popupId, setPopupId] = useState<string | null>(null)
  // Progression du chargement du fond de carte (variante home).
  const [mapLoaded, setMapLoaded] = useState(false)
  const [loadProgress, setLoadProgress] = useState(8)
  const [loadHidden, setLoadHidden] = useState(false)
  const clusters = useMemo(() => clusterStations(stations, zoom), [stations, zoom])
  // Pays des stations : une requête par point inconnu,
  // résultat mémorisé (état + localStorage). Échec silencieux → violet.
  // Résolu pour toutes les variantes : les délimitations pays en dépendent.
  useEffect(() => {
    const missing = stations.filter((s) => !countryById[s.id])
    if (missing.length === 0) return
    let cancelled = false
    const lang = i18n.language === 'en' ? 'en' : 'fr'
    void Promise.all(
      missing.map((s) =>
        getStationCountry(s.lat, s.lng, lang).then((country) => ({ id: s.id, country })),
      ),
    ).then((results) => {
      if (cancelled) return
      setCountryById((prev) => {
        const next = { ...prev }
        for (const { id, country } of results) {
          if (country) next[id] = country
        }
        return next
      })
    })
    return () => {
      cancelled = true
    }
  }, [stations, countryById, i18n.language])
  // Codes ISO à délimiter : pays des stations en base, Sénégal par défaut.
  const boundaryCodes = useMemo(() => {
    const codes = new Set<string>()
    for (const s of stations) {
      const code = countryById[s.id]?.code
      if (code) codes.add(code)
    }
    return codes.size > 0 ? [...codes] : ['SN']
  }, [stations, countryById])
  // Légende pays : ordre d'apparition, Sénégal (base) toujours violet.
  const countryLegend = useMemo(() => {
    if (variant !== 'home') return null
    const order: string[] = []
    const names: Record<string, string> = {}
    for (const s of stations) {
      const country = countryById[s.id]
      if (!country) continue
      if (!order.includes(country.code)) {
        order.push(country.code)
        names[country.code] = country.name
      }
    }
    if (order.length === 0) return null
    return order.map((code) => ({
      code,
      name: names[code],
      color: countryColor(code, order),
    }))
  }, [variant, stations, countryById])
  const countryColorFor = (stationId: string): string => {
    const code = countryById[stationId]?.code
    if (!code || !countryLegend) return '#5b1a92'
    return countryLegend.find((entry) => entry.code === code)?.color ?? '#5b1a92'
  }
  // Barre de progression du fond de carte (variante home) : paliers animés
  // jusqu'au chargement du style, puis 100 % et disparition en fondu.
  useEffect(() => {
    if (variant !== 'home' || prefersReducedMotion()) return
    if (mapLoaded) {
      setLoadProgress(100)
      const done = window.setTimeout(() => setLoadHidden(true), 600)
      return () => window.clearTimeout(done)
    }
    setLoadHidden(false)
    const t1 = window.setTimeout(() => setLoadProgress(45), 400)
    const t2 = window.setTimeout(() => setLoadProgress(75), 1400)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [variant, mapLoaded])
  // Variante home : un repère par station, jamais de regroupement —
  // « Toutes » affiche toujours chaque station individuellement.
  const homeClusters: Cluster[] = useMemo(
    () =>
      stations.map((station) => ({
        id: `c-${station.id}`,
        lat: station.lat,
        lng: station.lng,
        count: 1,
        stations: [station],
      })),
    [stations],
  )
  const displayClusters = variant === 'home' ? homeClusters : clusters

  const numberFormat = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'fr-FR', {
        maximumFractionDigits: 1,
      }),
    [i18n.language],
  )

  const selectedStation = stations.find((s) => s.id === selectedId) ?? null
  const routeActive = routeStatus !== 'idle'
  const routing = routeStatus === 'locating' || routeStatus === 'calculating'

  const brand = theme === 'dark' ? '#a969d5' : '#5b1a92'
  // Variante home : fond streets, plus clair et épuré pour faire ressortir
  // les marqueurs (le relief outdoors reste pour la page Stations).
  const mapStyle =
    styleMode === 'satellite'
      ? STATION_MAP_SATELLITE_STYLE
      : styleMode === 'plan'
        ? theme === 'dark'
          ? STATION_MAP_DARK_STYLE
          : STATION_MAP_STREETS_STYLE
        : theme === 'dark'
          ? STATION_MAP_DARK_STYLE
          : variant === 'home'
            ? STATION_MAP_STREETS_STYLE
            : STATION_MAP_RELIEF_STYLE
  const is3D = styleMode === '3d'

  const chooseStyle = useCallback((mode: StyleMode) => {
    setStyleMode(mode)
    setLayersOpen(false)
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, mode)
    } catch {
      /* stockage indisponible */
    }
  }, [])

  // Repli automatique vers Plan si les performances 3D sont dégradées.
  useEffect(() => {
    if (styleMode !== '3d' || fpsCheckedRef.current) return
    fpsCheckedRef.current = true
    let frames = 0
    let raf = 0
    const start = performance.now()
    const tick = () => {
      frames += 1
      if (performance.now() - start < 2500) {
        raf = requestAnimationFrame(tick)
      } else {
        const fps = frames / ((performance.now() - start) / 1000)
        if (fps < 24) {
          setStyleMode('plan')
          info(t('stations.fallback3D'))
        }
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [styleMode, info, t])

  // Bloc compact quand la carte est basse.
  useEffect(() => {
    const node = wrapRef.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      setCompact(entries[0].contentRect.height < 400)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // Fermeture des menus au clic extérieur / Échap.
  useEffect(() => {
    if (!layersOpen && !legendOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (
        !layersMenuRef.current?.contains(event.target as Node) &&
        !legendRef.current?.contains(event.target as Node)
      ) {
        setLayersOpen(false)
        setLegendOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLayersOpen(false)
        setLegendOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [layersOpen, legendOpen])

  const easeToStation = useCallback((lat: number, lng: number, zoomLevel = 13) => {
    const map = mapRef.current
    if (!map) return
    if (prefersReducedMotion()) {
      map.jumpTo({ center: [lng, lat], zoom: zoomLevel })
      return
    }
    map.easeTo({ center: [lng, lat], zoom: zoomLevel, duration: EASE_MS })
  }, [])

  const fitToStations = useCallback(
    (list: Station[] = stations) => {
      const map = mapRef.current
      if (!map || list.length === 0) return
      if (list.length === 1) {
        easeToStation(list[0].lat, list[0].lng)
        return
      }
      const lngs = list.map((s) => s.lng)
      const lats = list.map((s) => s.lat)
      map.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 48, duration: prefersReducedMotion() ? 0 : EASE_MS },
      )
    },
    [stations, easeToStation],
  )

  // Recadrage piloté par le parent (filtres, « rechercher dans cette zone »).
  const fitSignalRef = useRef(fitSignal)
  useEffect(() => {
    if (fitSignalRef.current === fitSignal) return
    fitSignalRef.current = fitSignal
    fitToStations()
  }, [fitSignal, fitToStations])
  // Vol vers la station sélectionnée (liste <-> carte synchronisées).
  // easeTo conserve le pitch du mode courant, transition ≤ 600 ms.
  useEffect(() => {
    if (!interactive || !selectedId) return
    const station = stations.find((s) => s.id === selectedId)
    if (station) easeToStation(station.lat, station.lng)
  }, [selectedId, stations, interactive, easeToStation])

  // Changer de station annule l'itinéraire en cours.
  useEffect(() => {
    setRouteGeo(null)
    setStartPoint(null)
    setRouteInfo(null)
    setRouteError(null)
    setRouteStatus('idle')
    setAddrQuery('')
    setAddrResults([])
    prevCameraRef.current = null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  // Notifie le panneau parent de l'état d'itinéraire (durée/distance).
  useEffect(() => {
    onRouteStateChange?.({
      status: routeStatus,
      stationId: selectedId ?? null,
      durationMin: routeInfo?.durationMin ?? null,
      distanceKm: routeInfo?.distanceKm ?? null,
    })
  }, [routeStatus, routeInfo, selectedId, onRouteStateChange])

  const routeRequestNonce = useRef(0)

  // Démarre l'itinéraire à la demande du panneau (bouton Aperçu).
  useEffect(() => {
    if (!interactive || !routeRequest || routeRequest.nonce === routeRequestNonce.current) return
    routeRequestNonce.current = routeRequest.nonce
    startRoute()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeRequest, interactive])

  // Séquence d'intro : cadre toutes les stations une fois armé.
  const introPlayed = useRef(false)
  useEffect(() => {
    if (!playIntro || introPlayed.current) return
    introPlayed.current = true
    fitToStations()
  }, [playIntro, fitToStations])

  const resetNorth = useCallback(() => {
    const map = mapRef.current
    if (!map) return
    const view = map.getMap()
    const pitch = is3D ? PITCH_3D : 0
    if (prefersReducedMotion()) {
      view.jumpTo({ bearing: 0, pitch })
    } else {
      view.easeTo({ bearing: 0, pitch, duration: 400 })
    }
    setBearing(0)
  }, [is3D])

  const locateMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      error(t('stations.locationUnavailable'), t('stations.geoUnavailableHint'))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const coords = { lng: position.coords.longitude, lat: position.coords.latitude }
        setUserDot(coords)
        const map = mapRef.current
        if (map) {
          if (prefersReducedMotion()) {
            map.jumpTo({ center: [coords.lng, coords.lat], zoom: 14 })
          } else {
            map.easeTo({ center: [coords.lng, coords.lat], zoom: 14, duration: 600 })
          }
        }
        info(t('stations.located'))
      },
      (geoError) => {
        setLocating(false)
        const hint =
          geoError.code === geoError.PERMISSION_DENIED
            ? t('stations.geoDeniedHint')
            : geoError.code === geoError.TIMEOUT
              ? t('stations.geoTimeoutHint')
              : t('stations.geoUnavailableHint')
        error(t('stations.locationUnavailable'), hint)
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  }, [error, info, t])

  /* ---------------- Itinéraire in-app (un seul appel API par clic) ---------------- */

  const formatDuration = useCallback(
    (minutes: number): string => {
      const total = Math.round(minutes)
      if (total < 60) return t('stations.routeMin', { minutes: total })
      return t('stations.routeHour', { h: Math.floor(total / 60), m: total % 60 })
    },
    [t],
  )

  const calculateRoute = useCallback(
    async (originLng: number, originLat: number, originLabel: string) => {
      const station = stations.find((s) => s.id === selectedId) ?? stations[0] ?? null
      if (!station) return
      lastOriginRef.current = { lng: originLng, lat: originLat, label: originLabel }
      setRouteStatus('calculating')
      setRouteError(null)
      try {
        const url =
          `https://api.mapbox.com/directions/v5/mapbox/driving/` +
          `${originLng},${originLat};${station.lng},${station.lat}` +
          `?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`
        const response = await fetch(url)
        if (!response.ok) throw new Error('api')
        const data = await response.json()
        const route = data.routes?.[0] as
          | { geometry: RouteGeometry; duration: number; distance: number }
          | undefined
        if (!route) {
          setRouteError('empty')
          setRouteStatus('address')
          return
        }
        const map = mapRef.current
        if (map && !prevCameraRef.current) {
          prevCameraRef.current = {
            center: map.getCenter().toArray() as [number, number],
            zoom: map.getZoom(),
            bearing: map.getBearing(),
            pitch: map.getPitch(),
          }
        }
        setRouteGeo(route.geometry)
        setStartPoint({ lng: originLng, lat: originLat })
        setRouteInfo({
          originLng,
          originLat,
          originLabel,
          destLng: station.lng,
          destLat: station.lat,
          durationMin: route.duration / 60,
          distanceKm: route.distance / 1000,
        })
        setRouteStatus('ready')
        if (map) {
          const lngs = route.geometry.coordinates.map((c) => c[0])
          const lats = route.geometry.coordinates.map((c) => c[1])
          const mobile = window.innerWidth < 640
          map.fitBounds(
            [
              [Math.min(...lngs), Math.min(...lats)],
              [Math.max(...lngs), Math.max(...lats)],
            ],
            {
              padding: mobile
                ? { top: 70, bottom: 220, left: 16, right: 16 }
                : { top: 90, bottom: 170, left: 430, right: 90 },
              duration: prefersReducedMotion() ? 0 : 600,
            },
          )
        }
      } catch {
        setRouteError('api')
        setRouteStatus('error')
      }
    },
    [stations, selectedId],
  )

  const startRoute = useCallback(() => {
    if (routeStatus === 'locating' || routeStatus === 'calculating') return
    setRouteError(null)
    setRouteStatus('locating')
    if (!('geolocation' in navigator)) {
      setRouteError('geo')
      setRouteStatus('address')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void calculateRoute(
          position.coords.longitude,
          position.coords.latitude,
          t('stations.youAreHere'),
        )
      },
      () => {
        setRouteError('geo')
        setRouteStatus('address')
      },
      { timeout: 10000 },
    )
  }, [routeStatus, calculateRoute, t])

  const clearRoute = useCallback(
    (restoreCamera = true) => {
      setRouteGeo(null)
      setStartPoint(null)
      setRouteInfo(null)
      setRouteError(null)
      setRouteStatus('idle')
      setAddrQuery('')
      setAddrResults([])
      const map = mapRef.current
      const prev = prevCameraRef.current
      prevCameraRef.current = null
      if (restoreCamera && map && prev) {
        if (prefersReducedMotion()) {
          map.jumpTo({ center: prev.center, zoom: prev.zoom, bearing: prev.bearing, pitch: prev.pitch })
        } else {
          map.easeTo({ center: prev.center, zoom: prev.zoom, bearing: prev.bearing, pitch: prev.pitch, duration: EASE_MS })
        }
      }
    },
    [],
  )

  // Recherche d'adresse Mapbox (repli quand la position est indisponible).
  useEffect(() => {
    if (routeStatus !== 'address' || addrQuery.trim().length < 3) {
      setAddrResults([])
      setAddrSearching(false)
      return
    }
    setAddrSearching(true)
    const controller = new AbortController()
    abortRef.current = controller
    const timer = window.setTimeout(() => {
      const lang = i18n.language === 'en' ? 'en' : 'fr'
      fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(addrQuery.trim())}.json` +
          `?access_token=${MAPBOX_TOKEN}&country=BI&limit=5&language=${lang}&autocomplete=true`,
        { signal: controller.signal },
      )
        .then((response) => {
          if (!response.ok) throw new Error('api')
          return response.json()
        })
        .then((data) => {
          setAddrResults(
            ((data.features ?? []) as Array<{ id: string; place_name: string; center: [number, number] }>).map(
              (feature) => ({ id: feature.id, place_name: feature.place_name, center: feature.center }),
            ),
          )
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setAddrResults([])
        })
        .finally(() => setAddrSearching(false))
    }, 350)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [addrQuery, routeStatus, i18n.language])

  const routeSummary =
    routeInfo === null
      ? null
      : `${formatDuration(routeInfo.durationMin)} · ${t('stations.routeKm', { distance: numberFormat.format(routeInfo.distanceKm) })}`

  const mapsUrl = (origin?: { lat: number; lng: number } | null) => {
    const station = stations.find((s) => s.id === selectedId) ?? stations[0]
    if (!station) return 'https://www.google.com/maps'
    const dest = `${station.lat},${station.lng}`
    return origin
      ? `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${dest}`
      : `https://www.google.com/maps/dir/?api=1&destination=${dest}`
  }

  if (!MAPBOX_TOKEN) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-xl border bg-card text-sm text-muted-foreground',
          className,
        )}
      >
        {t('stations.mapUnavailable')}
      </div>
    )
  }

  const handleClusterClick = (cluster: Cluster) => {
    if (!interactive) return
    if (cluster.count > 1) {
      easeToStation(cluster.lat, cluster.lng)
      return
    }
    onSelect?.(cluster.stations[0].id)
  }

  const iconButtonClass = cn(
    'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-background/90 text-foreground shadow backdrop-blur transition-colors hover:text-brand',
    FOCUS_RING,
  )

  return (
    <div
      ref={wrapRef}
      role="region"
      aria-label={ariaLabel}
      className={cn('relative overflow-hidden bg-card', framed && 'rounded-xl border', className)}
    >
      <Map
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        mapStyle={mapStyle}
        terrain={is3D ? { source: 'mapbox-dem', exaggeration: 1.2 } : undefined}
        pitch={is3D ? PITCH_3D : 0}
        cooperativeGestures={cooperativeGestures}
        dragRotate
        attributionControl={false}
        initialViewState={{
          bounds: [BOUNDS.minLng, BOUNDS.minLat, BOUNDS.maxLng, BOUNDS.maxLat],
          fitBoundsOptions: { padding: 40 },
        }}
        interactive={interactive}
        onMove={(event) => {
          setZoom(event.viewState.zoom)
          setCenterLat(event.viewState.latitude)
          // `move` se déclenche à tout changement de caméra (dont la rotation) :
          // garantit un cap frais même si l'événement `rotate` est manqué.
          setBearing(event.viewState.bearing)
          // Geste natif uniquement (pas le recadrage programmatique) :
          // fait apparaître « Rechercher dans cette zone ».
          const nativeGesture = (event as unknown as { originalEvent?: unknown }).originalEvent
          if (nativeGesture) onMapInteraction?.()
        }}
        onLoad={() => setMapLoaded(true)}
        onRotate={(event) => {
          setBearing(event.viewState.bearing)
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {is3D && (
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
        {/* Délimitations pays : vraies frontières admin-0 Mapbox (lignes),
            filtrées sur les ISO détectés depuis les stations en base. */}
        <Source id="country-boundaries" type="vector" url="mapbox://mapbox.mapbox-streets-v8">
          <Layer
            id="country-boundaries-casing"
            source-layer="admin"
            type="line"
            filter={[
              'all',
              ['==', ['get', 'admin_level'], 0],
              ['in', ['get', 'iso_3166_1'], ['literal', boundaryCodes]],
            ]}
            paint={{
              'line-color': '#ffffff',
              'line-width': 5,
              'line-opacity': 0.55,
            }}
          />
          <Layer
            id="country-boundaries-line"
            source-layer="admin"
            type="line"
            filter={[
              'all',
              ['==', ['get', 'admin_level'], 0],
              ['in', ['get', 'iso_3166_1'], ['literal', boundaryCodes]],
            ]}
            paint={{
              'line-color': brand,
              'line-width': 2.5,
            }}
          />
        </Source>
        {routeGeo && (
          <Source
            id="route"
            type="geojson"
            data={{ type: 'Feature', properties: {}, geometry: routeGeo }}
          >
            <Layer
              id="route-casing"
              type="line"
              layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              paint={{
                'line-color': '#ffffff',
                'line-width': 8,
                'line-opacity': 0.9,
              }}
            />
            <Layer
              id="route-line"
              type="line"
              layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              paint={{
                'line-color': '#5b1a92',
                'line-width': variant === 'home' ? 6 : 5,
              }}
            />
          </Source>
        )}
        {routeInfo && routeGeo && routeGeo.coordinates.length > 1 && (
          <Marker
            longitude={routeGeo.coordinates[Math.floor(routeGeo.coordinates.length / 2)][0]}
            latitude={routeGeo.coordinates[Math.floor(routeGeo.coordinates.length / 2)][1]}
            pitchAlignment="viewport"
            rotationAlignment="viewport"
            offset={[0, -18]}
          >
            <div className="rounded-md bg-white px-2 py-1 text-center shadow-md">
              <p className="text-sm font-medium leading-tight text-slate-900">
                {formatDuration(routeInfo.durationMin)}
              </p>
              <p className="text-[11px] leading-tight text-slate-500">
                {t('stations.routeKm', { distance: numberFormat.format(routeInfo.distanceKm) })}
              </p>
            </div>
          </Marker>
        )}
        {markersArmed &&
          displayClusters.map((cluster, index) => {
            const isCluster = cluster.count > 1
            const isSelected = cluster.count === 1 && cluster.stations[0].id === selectedId
            const station = cluster.stations[0]
            return (
              <Marker
                key={cluster.id}
                longitude={cluster.lng}
                latitude={cluster.lat}
                pitchAlignment="viewport"
                rotationAlignment="viewport"
                onClick={() => {
                  handleClusterClick(cluster)
                  if (variant === 'home' && cluster.count === 1) {
                    setPopupId(cluster.stations[0].id)
                  }
                }}
              >
                {isCluster ? (
                  <button
                    type="button"
                    aria-label={`${cluster.count} stations`}
                    className={cn(
                      'flex h-10 min-w-10 items-center justify-center rounded-full border-2 border-white px-2 text-sm font-bold text-white shadow-lg',
                      'bg-brand hover:bg-brand/90',
                      FOCUS_RING,
                    )}
                  >
                    {cluster.count}
                  </button>
                ) : variant === 'home' ? (
                  <button
                    type="button"
                    aria-label={
                      countryById[station.id]
                        ? `${station.name} — ${countryById[station.id].name}`
                        : station.name
                    }
                    aria-current={isSelected ? 'true' : undefined}
                    style={{ animationDelay: `${Math.min(index, 15) * 90}ms` }}
                    className={cn(
                      'marker-drop relative block transition-transform hover:scale-110',
                      isSelected && 'scale-125',
                      FOCUS_RING,
                    )}
                  >
                    {isSelected && (
                      <>
                        <span aria-hidden="true" className="marker-echo absolute inset-0 rounded-full" style={{ border: '2px solid var(--brand)' }} />
                        <span aria-hidden="true" className="marker-echo marker-echo-2 absolute inset-0 rounded-full" style={{ border: '2px solid var(--brand)' }} />
                      </>
                    )}
                    <span
                      aria-hidden="true"
                      className="flex size-12 items-center justify-center rounded-full border-[3px] border-white shadow-lg"
                      style={{ backgroundColor: countryColorFor(station.id) }}
                    >
                      <Fuel className="size-6 text-white" />
                    </span>
                    <span className="sr-only">{station.name}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={uniformMarkers ? station.name : `${station.name} — ${station.openNow ? t('stations.open') : t('stations.closed')}`}
                    aria-current={isSelected ? 'true' : undefined}
                    style={{ animationDelay: `${Math.min(index, 15) * 50}ms` }}
                    className={cn(
                      'marker-drop relative block transition-transform hover:scale-110',
                      station.openNow || uniformMarkers ? 'text-brand' : 'text-muted-foreground',
                      (isSelected || highlightedId === station.id) && 'scale-125 drop-shadow-xl',
                      FOCUS_RING,
                    )}
                  >
                    {isSelected && (
                      <span aria-hidden="true" className="marker-pulse absolute -inset-1 rounded-full border-2 border-brand" />
                    )}
                    <span key={isSelected ? 'selected' : 'idle'} className={cn('block', isSelected && 'marker-bounce')}>
                      <StationPin className="size-11 drop-shadow-md" />
                    </span>
                    <span className="sr-only">{station.name}</span>
                  </button>
                )}
              </Marker>
            )
          })}
        {startPoint && (
          <Marker
            longitude={startPoint.lng}
            latitude={startPoint.lat}
            pitchAlignment="viewport"
            rotationAlignment="viewport"
          >
            <span
              role="img"
              aria-label={t('stations.youAreHere')}
              className="block size-4 rounded-full border-2 border-white bg-blue-600 shadow"
            />
          </Marker>
        )}
        {userDot && !startPoint && (
          <Marker
            longitude={userDot.lng}
            latitude={userDot.lat}
            pitchAlignment="viewport"
            rotationAlignment="viewport"
          >
            <span
              role="img"
              aria-label={t('stations.youAreHere')}
              className="block size-4 rounded-full border-2 border-white bg-blue-600 shadow"
            />
          </Marker>
        )}
        {variant === 'home' &&
          popupId &&
          (() => {
            const popupStation = stations.find((s) => s.id === popupId) ?? null
            if (!popupStation) return null
            const country = countryById[popupStation.id]?.name ?? null
            return (
              <Popup
                longitude={popupStation.lng}
                latitude={popupStation.lat}
                anchor="top"
                offset={18}
                closeOnClick={false}
                maxWidth="280px"
                onClose={() => setPopupId(null)}
                className="[&_.mapboxgl-popup-content]:rounded-2xl [&_.mapboxgl-popup-content]:border [&_.mapboxgl-popup-content]:border-border [&_.mapboxgl-popup-content]:bg-card [&_.mapboxgl-popup-content]:p-0 [&_.mapboxgl-popup-content]:shadow-xl [&_.mapboxgl-popup-content]:dark:bg-card"
              >
                <div className="w-60 p-4">
                  <p className="pr-6 text-sm font-bold leading-snug text-foreground">
                    {popupStation.name}
                  </p>
                  {popupStation.code && (
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {popupStation.code}
                    </p>
                  )}
                  {country && (
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold">
                      <span
                        aria-hidden="true"
                        className="size-2 rounded-full"
                        style={{ backgroundColor: countryColorFor(popupStation.id) }}
                      />
                      {country}
                    </p>
                  )}
                  <dl className="mt-3 space-y-1.5 text-xs">
                    {popupStation.phone && (
                      <div className="flex items-center gap-2">
                        <dt className="shrink-0 font-semibold text-muted-foreground">
                          {t('stations.colPhone')}
                        </dt>
                        <dd className="min-w-0 truncate tabular-nums">
                          <a
                            href={`tel:${popupStation.phone.replace(/[\s_]+/g, '')}`}
                            className="underline decoration-brand/30 underline-offset-4 hover:text-brand"
                          >
                            {popupStation.phone}
                          </a>
                        </dd>
                      </div>
                    )}
                    {popupStation.email && (
                      <div className="flex items-center gap-2">
                        <dt className="shrink-0 font-semibold text-muted-foreground">
                          {t('stations.colEmail')}
                        </dt>
                        <dd className="min-w-0 truncate">
                          <a
                            href={`mailto:${popupStation.email}`}
                            className="underline decoration-brand/30 underline-offset-4 hover:text-brand"
                          >
                            {popupStation.email}
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                  {interactive && (
                    <button
                      type="button"
                      onClick={startRoute}
                      disabled={routing}
                      className={cn(
                        'mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-bold text-brand-foreground transition-colors hover:bg-brand/90 disabled:opacity-70',
                        FOCUS_RING,
                      )}
                    >
                      {routing ? (
                        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Navigation className="size-4" aria-hidden="true" />
                      )}
                      {t('stations.directions')}
                    </button>
                  )}
                </div>
              </Popup>
            )
          })()}
      </Map>

      {/* Barre de progression du chargement du fond de carte (home). */}
      {variant === 'home' && !loadHidden && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20" aria-hidden={!mapLoaded}>
          <div className="h-1 w-full bg-foreground/10">
            <div
              className="h-full bg-[#ff4b00] motion-safe:transition-all motion-safe:duration-500"
              style={{ width: `${mapLoaded ? 100 : loadProgress}%` }}
            />
          </div>
          {!mapLoaded && <span className="sr-only">{t('home.reseauLoading')}</span>}
        </div>
      )}

      {/* Compteur + recentrage (haut-gauche, hors zone de collision ; masqué en variante home) */}
      {showControls && variant !== 'home' && (
        <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2">
          <span className="rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-semibold shadow backdrop-blur">
            {stations.length} station{stations.length > 1 ? 's' : ''}
          </span>
          {interactive && stations.length > 1 && (
            <button
              type="button"
              onClick={() => fitToStations()}
              className={cn(
                'pointer-events-auto inline-flex min-h-8 items-center gap-1 rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-medium shadow backdrop-blur transition-colors hover:bg-background',
                FOCUS_RING,
              )}
            >
              <Maximize2 className="size-3" aria-hidden="true" />
              {t('stations.recenter')}
            </button>
          )}
        </div>
      )}

      {/* Pile basse : carte itinéraire (variante home : centrée, plus de panneau) */}
      <div className={cn(
        'pointer-events-none absolute bottom-4 left-4 z-10 flex max-w-[min(400px,calc(100%-2rem))] flex-col gap-2 max-sm:inset-x-4',
        variant === 'home' && 'lg:left-1/2 lg:-translate-x-1/2',
      )}>
        {routeActive && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto max-h-64 overflow-y-auto rounded-xl border border-border bg-background/95 p-4 shadow-xl backdrop-blur"
          >
            {routeStatus === 'locating' || routeStatus === 'calculating' ? (
              <p className="flex items-center gap-2 text-sm">
                <LoaderCircle className="size-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
                {routeStatus === 'locating' ? t('stations.routeNeedsLocation') : t('stations.routeCalculating')}
              </p>
            ) : routeStatus === 'ready' && routeInfo ? (
              <div className="space-y-3">
                <p className="text-sm font-bold">{routeSummary}</p>
                <p className="text-xs leading-5 text-muted-foreground">
                  {routeInfo.originLabel} → {selectedStation?.name}
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={mapsUrl({ lat: routeInfo.originLat, lng: routeInfo.originLng })}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors hover:border-brand hover:text-brand',
                      FOCUS_RING,
                    )}
                  >
                    <Navigation className="size-4" aria-hidden="true" />
                    {t('stations.openInMaps')}
                  </a>
                  <button
                    type="button"
                    onClick={() => clearRoute()}
                    className={cn(
                      'inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground',
                      FOCUS_RING,
                    )}
                  >
                    <X className="size-4" aria-hidden="true" />
                    {t('stations.clearRoute')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-bold">
                  {routeError === 'empty' ? t('stations.noRouteFound') : t('stations.locationUnavailable')}
                </p>
                {routeStatus === 'error' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const origin = lastOriginRef.current
                      if (origin) void calculateRoute(origin.lng, origin.lat, origin.label)
                      else startRoute()
                    }}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground',
                      FOCUS_RING,
                    )}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    {t('stations.retry')}
                  </button>
                ) : (
                  <>
                    <label htmlFor="route-start" className="block text-xs font-semibold text-muted-foreground">
                      {t('stations.startAddress')}
                    </label>
                    <input
                      id="route-start"
                      type="text"
                      value={addrQuery}
                      onChange={(e) => setAddrQuery(e.target.value)}
                      placeholder={t('stations.startAddressPlaceholder')}
                      autoComplete="off"
                      className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    />
                    {addrSearching && (
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                        {t('home.reseauLoading')}
                      </p>
                    )}
                    {addrResults.length > 0 && (
                      <ul className="max-h-36 space-y-1 overflow-y-auto">
                        {addrResults.map((suggestion) => (
                          <li key={suggestion.id}>
                            <button
                              type="button"
                              onClick={() =>
                                void calculateRoute(
                                  suggestion.center[0],
                                  suggestion.center[1],
                                  suggestion.place_name,
                                )
                              }
                              className={cn(
                                'block w-full rounded-lg px-2 py-2 text-left text-xs leading-5 transition-colors hover:bg-accent',
                                FOCUS_RING,
                              )}
                            >
                              {suggestion.place_name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={mapsUrl(
                          lastOriginRef.current
                            ? { lat: lastOriginRef.current.lat, lng: lastOriginRef.current.lng }
                            : null,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(
                          'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors hover:border-brand hover:text-brand',
                          FOCUS_RING,
                        )}
                      >
                        <Navigation className="size-4" aria-hidden="true" />
                        {t('stations.openInMaps')}
                      </a>
                      <button
                        type="button"
                        onClick={() => clearRoute()}
                        className={cn(
                          'inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground',
                          FOCUS_RING,
                        )}
                      >
                        <X className="size-4" aria-hidden="true" />
                        {t('stations.clearRoute')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {showSelectedBlock && selectedStation && (
          <div className="pointer-events-auto flex min-h-11 items-center gap-2 overflow-hidden rounded-full bg-background/92 py-1.5 pl-3 pr-1.5 shadow-lg backdrop-blur">
            {selectedStation.openNow ? (
              <Badge className="shrink-0">{t('stations.open')}</Badge>
            ) : (
              <Badge variant="outline" className="shrink-0">{t('stations.closed')}</Badge>
            )}
            {compact ? (
              <>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{selectedStation.name}</span>
                {detailsHref && (
                  <Link
                    to={detailsHref}
                    className={cn(
                      'shrink-0 rounded-full px-2 py-2 text-xs font-bold text-brand underline decoration-brand/30 underline-offset-4',
                      FOCUS_RING,
                    )}
                  >
                    {t('stations.viewDetails')}
                  </Link>
                )}
              </>
            ) : routeActive && routeSummary ? (
              <>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{selectedStation.name}</span>
                <span className="shrink-0 truncate text-xs font-bold text-brand">{routeSummary}</span>
                <button
                  type="button"
                  aria-label={t('stations.clearRoute')}
                  onClick={() => clearRoute()}
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent',
                    FOCUS_RING,
                  )}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{selectedStation.name}</span>
                <span className="hidden shrink-0 truncate text-xs text-muted-foreground sm:inline">
                  {selectedStation.hours}
                </span>
                <button
                  type="button"
                  aria-label={t('stations.directions')}
                  title={t('stations.directions')}
                  disabled={routeStatus === 'locating' || routeStatus === 'calculating'}
                  onClick={startRoute}
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground shadow transition-transform hover:scale-105 disabled:opacity-60',
                    FOCUS_RING,
                  )}
                >
                  {routeStatus === 'locating' || routeStatus === 'calculating' ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Navigation className="size-4" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        )}

        {interactive && variant !== 'home' && (
          <div className="pointer-events-auto flex items-end gap-2">
            <LayersControl
              menuRef={layersMenuRef}
              layersOpen={layersOpen}
              onToggle={() => {
                setLayersOpen((v) => !v)
                setLegendOpen(false)
              }}
              styleMode={styleMode}
              onChoose={chooseStyle}
            />
            <LegendControl
              menuRef={legendRef}
              legendOpen={legendOpen}
              onToggle={() => {
                setLegendOpen((v) => !v)
                setLayersOpen(false)
              }}
              variant={variant}
            />
          </div>
        )}
      </div>

      {/* Variante home : Calques + Légende en colonne en haut à gauche (carte aérée) */}
      {variant === 'home' && interactive && (
        <div className="pointer-events-none absolute left-4 top-4 z-10">
          <div className="pointer-events-auto flex flex-col gap-2">
            <LayersControl
              menuRef={layersMenuRef}
              layersOpen={layersOpen}
              onToggle={() => {
                setLayersOpen((v) => !v)
                setLegendOpen(false)
              }}
              styleMode={styleMode}
              onChoose={chooseStyle}
              menuPosition="below"
            />
            <LegendControl
              menuRef={legendRef}
              legendOpen={legendOpen}
              onToggle={() => {
                setLegendOpen((v) => !v)
                setLayersOpen(false)
              }}
              variant={variant}
              menuPosition="below"
              uniformMarkers={uniformMarkers}
              countryLegend={countryLegend}
            />
          </div>
        </div>
      )}

      {/* Variante home : bouton Itinéraire vers la station sélectionnée */}
      {variant === 'home' && interactive && selectedStation && !routeActive && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex justify-start md:bottom-6">
          <button
            type="button"
            title={selectedStation.name}
            disabled={routing}
            onClick={startRoute}
            className={cn(
              'pointer-events-auto inline-flex h-12 min-h-12 items-center gap-2 rounded-md bg-brand px-6 text-sm font-bold text-brand-foreground shadow-xl transition-transform hover:scale-105 disabled:opacity-70',
              FOCUS_RING,
            )}
          >
            {routing ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Navigation className="size-4" aria-hidden="true" />
            )}
            {t('stations.directions')}
            <span className="sr-only">{selectedStation.name}</span>
          </button>
        </div>
      )}

      {/* Pile droite : contrôles, échelle, attribution */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-10 flex flex-col items-end gap-2 max-sm:bottom-[76px]">
        {interactive && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              aria-label={t('stations.zoomIn')}
              onClick={() => mapRef.current?.zoomIn()}
              className={iconButtonClass}
            >
              <span aria-hidden="true" className="text-lg font-bold leading-none">+</span>
            </button>
            <button
              type="button"
              aria-label={t('stations.zoomOut')}
              onClick={() => mapRef.current?.zoomOut()}
              className={iconButtonClass}
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t('stations.locateMe')}
              onClick={locateMe}
              className={iconButtonClass}
            >
              {locating ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="size-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-label={t('stations.resetNorth')}
              title={t('stations.resetNorth')}
              aria-disabled={Math.abs(bearing) < 0.5}
              onClick={resetNorth}
              className={cn(iconButtonClass, Math.abs(bearing) < 0.5 && 'opacity-40')}
            >
              <span
                aria-hidden="true"
                className="flex motion-safe:transition-transform motion-safe:duration-150"
                style={{ transform: `rotate(${-bearing}deg)` }}
              >
                <Compass className="size-4" />
              </span>
            </button>
          </div>
        )}
        <ScaleBar zoom={zoom} lat={centerLat} />
        <div className="pointer-events-auto rounded bg-background/80 px-1.5 py-0.5 text-[10px] backdrop-blur">
          ©{' '}
          <a className="underline" href="https://www.mapbox.com/about/maps/" target="_blank" rel="noreferrer">
            Mapbox
          </a>{' '}
          ©{' '}
          <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{' '}
          <a className="underline" href="https://apps.mapbox.com/feedback/" target="_blank" rel="noreferrer">
            {t('stations.attributionImprove')}
          </a>
        </div>
      </div>
    </div>
  )
}
