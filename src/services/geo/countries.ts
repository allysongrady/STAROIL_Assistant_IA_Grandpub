// Pays d'une station par géocodage inverse Mapbox, avec cache localStorage.
// Utilisé pour colorer les repères et les zones par pays sur la carte.
import { MAPBOX_TOKEN } from '@/config'

export interface StationCountry {
  /** Code ISO alpha-2 en majuscules (ex. SN). */
  code: string
  /** Nom localisé du pays. */
  name: string
}

const CACHE_KEY = 'star-oil.country-cache'
const CACHE_VERSION = 2

interface CountryCache {
  version: number
  entries: Record<string, StationCountry>
}

function cacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(3)},${lng.toFixed(3)}`
}

function readCache(): CountryCache {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return { version: CACHE_VERSION, entries: {} }
    const parsed = JSON.parse(raw) as Partial<CountryCache>
    if (parsed.version !== CACHE_VERSION || typeof parsed.entries !== 'object' || parsed.entries === null) {
      return { version: CACHE_VERSION, entries: {} }
    }
    return { version: CACHE_VERSION, entries: parsed.entries as Record<string, StationCountry> }
  } catch {
    return { version: CACHE_VERSION, entries: {} }
  }
}

function writeCache(entries: Record<string, StationCountry>): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ version: CACHE_VERSION, entries }))
  } catch {
    /* stockage indisponible : on continue sans cache */
  }
}

/** Palette brand par pays (le Sénégal, base historique, reste violet). */
export const COUNTRY_PALETTE = ['#5b1a92', '#ff4b00', '#c50063', '#9a56c4'] as const

export function countryColor(code: string, order: string[]): string {
  const sorted = [...order].sort((a, b) => (a === 'SN' ? -1 : b === 'SN' ? 1 : 0))
  const index = sorted.indexOf(code)
  if (index === -1) return COUNTRY_PALETTE[0]
  return COUNTRY_PALETTE[index % COUNTRY_PALETTE.length]
}

/**
 * Résout le pays d'un point (lat, lng). Retourne null si le géocodage
 * échoue (hors-ligne, quota, point hors pays) : l'appelant garde alors
 * la couleur violette par défaut.
 */
export async function getStationCountry(
  lat: number,
  lng: number,
  lang: string,
): Promise<StationCountry | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  const key = cacheKey(lat, lng)
  const cache = readCache()
  const cached = cache.entries[key]
  if (cached && typeof cached.code === 'string' && typeof cached.name === 'string') {
    return cached
  }

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json` +
        `?types=country&limit=1&language=${lang === 'en' ? 'en' : 'fr'}&access_token=${MAPBOX_TOKEN}`,
      { signal: controller.signal },
    )
    if (!response.ok) return null
    const data = (await response.json()) as {
      features?: Array<{ text?: string; properties?: { short_code?: string } }>
    }
    const feature = data.features?.[0]
    const code = feature?.properties?.short_code?.toUpperCase() ?? null
    const name = feature?.text ?? null
    if (!code || !name) return null
    const country = { code, name }
    writeCache({ ...readCache().entries, [key]: country })
    return country
  } catch {
    return null
  } finally {
    window.clearTimeout(timeout)
  }
}
